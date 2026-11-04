using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Data;
using Data.Entities;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.SignalR.Client;
using Microsoft.Extensions.Configuration;
using Npgsql;

namespace Tests;

/// <summary>Serverless-host settings: PORT binding and the long-poll hold time. Deployment only, no feature.</summary>
[Collection("db")]
public class S7HostingTests(DbFixture fx)
{
    const string Pw = "Correct-horse-1";
    static readonly JsonSerializerOptions J = new(JsonSerializerDefaults.Web);
    record Tok(string AccessToken, string RefreshToken, int ExpiresIn, string Role);
    record Issued(string Token, DateTimeOffset ExpiresAt);

    [Theory]
    [InlineData("8080", 8080)]
    [InlineData(" 80 ", 80)]
    [InlineData("65535", 65535)]
    [InlineData(null, null)]
    [InlineData("", null)]
    [InlineData("0", null)]
    [InlineData("65536", null)]
    [InlineData("-1", null)]
    [InlineData("http://x", null)]
    [InlineData("80;81", null)]
    public void PORT_is_used_only_when_it_is_a_valid_TCP_port(string? raw, int? expected) => Assert.Equal(expected, HostingConfig.PortFrom(raw));

    [Theory]
    [InlineData(null, 20)]
    [InlineData("", 20)]
    [InlineData("2", 2)]
    [InlineData("45", 45)]
    [InlineData("120", 120)]
    public void Long_poll_hold_time_defaults_to_20_seconds_and_is_configurable(string? raw, int seconds)
    {
        var c = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Hub:LongPollSeconds"] = raw }).Build();
        Assert.Equal(TimeSpan.FromSeconds(seconds), HostingConfig.PollTimeoutFrom(c));
    }

    [Theory]
    [InlineData("0")] [InlineData("1")] [InlineData("121")] [InlineData("-5")] [InlineData("abc")] [InlineData("20.5")]
    public void An_out_of_range_long_poll_setting_stops_the_API_at_start(string raw)
    {
        var c = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Hub:LongPollSeconds"] = raw }).Build();
        Assert.Throws<InvalidOperationException>(() => HostingConfig.PollTimeoutFrom(c));
        using var f = fx.Factory.WithWebHostBuilder(b => b.UseSetting("Hub:LongPollSeconds", raw));
        Assert.ThrowsAny<Exception>(() => f.CreateClient());
    }

    // The documented database connection string: verify-full against the CA certificate copied into the image.
    [Fact]
    public void The_documented_Supabase_connection_string_parses_to_VerifyFull_with_the_image_CA_path()
    {
        var b = new NpgsqlConnectionStringBuilder("Host=pooler.example;Port=5432;Database=postgres;Username=dbp_app.projectref;Password=x;SSL Mode=VerifyFull;Root Certificate=/app/certs/supabase-ca.crt;Maximum Pool Size=3;Timeout=15");
        Assert.Equal(SslMode.VerifyFull, b.SslMode);
        Assert.Equal("/app/certs/supabase-ca.crt", b.RootCertificate);
        Assert.Equal(3, b.MaxPoolSize);
        // The weaker fallback is a different mode and is not what the guide recommends.
        Assert.Equal(SslMode.Require, new NpgsqlConnectionStringBuilder("Host=h;SSL Mode=Require").SslMode);
    }

    // Idle polls end on their own at the configured time and the client simply asks again: the connection stays up and a later event still arrives.
    [Fact]
    public async Task Idle_long_polls_end_at_the_configured_time_and_the_client_keeps_the_connection_and_gets_the_next_event()
    {
        using var f = fx.Factory.WithWebHostBuilder(b => b.UseSetting("Hub:LongPollSeconds", "2"));
        async Task<(HttpClient C, string T)> Login(string id)
        {
            var c = f.CreateClient();
            var r = await c.PostAsJsonAsync("/api/v1/auth/login", new { identifier = id, password = Pw });
            Assert.Equal(HttpStatusCode.OK, r.StatusCode);
            var t = (await r.Content.ReadFromJsonAsync<Tok>(J))!.AccessToken;
            c.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", t);
            return (c, t);
        }
        var (nurse, nTok) = await Login(await fx.CreateStaffAsync(fx.ClinicA, Roles.Nurse, Pw));
        var p = await fx.CreatePatientAsync(fx.ClinicA, active: true, password: Pw);
        await fx.AddAppointmentTodayAsync(fx.ClinicA, p.PatientId);
        var (mother, _) = await Login(p.Phone);

        var polls = new List<DateTime>();
        var events = 0; var closed = false;
        await using var hub = new HubConnectionBuilder().WithUrl(new Uri(f.Server.BaseAddress, "/hubs/queue"), o =>
        {
            o.HttpMessageHandlerFactory = _ => new Counter(f.Server.CreateHandler(), polls);
            o.Transports = HttpTransportType.LongPolling;
            o.AccessTokenProvider = () => Task.FromResult<string?>(nTok);
        }).Build();
        hub.On("QueueChanged", () => Interlocked.Increment(ref events));
        hub.Closed += _ => { closed = true; return Task.CompletedTask; };
        await hub.StartAsync();

        await Task.Delay(7500); // idle: with a 2 s hold at least three polls must have been answered and re-issued
        int n; lock (polls) n = polls.Count;
        Assert.True(n >= 3, $"expected at least 3 polls in 7.5 s with a 2 s hold, saw {n}");
        Assert.False(closed, "an empty poll must not close the connection");

        var qr = (await (await nurse.PostAsJsonAsync("/api/v1/staff/qr-tokens", new { })).Content.ReadFromJsonAsync<Issued>(J))!.Token;
        Assert.Equal(HttpStatusCode.Created, (await mother.PostAsJsonAsync("/api/v1/checkins", new { token = qr, idempotencyKey = Guid.NewGuid().ToString() })).StatusCode);
        for (var t = 0; t < 4000 && Volatile.Read(ref events) == 0; t += 50) await Task.Delay(50);
        Assert.True(events >= 1, "the event after several empty polls should still arrive");
        Assert.False(closed);
    }

    sealed class Counter(HttpMessageHandler inner, List<DateTime> polls) : DelegatingHandler(inner)
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            if (request.Method == HttpMethod.Get && request.RequestUri!.AbsolutePath.StartsWith("/hubs/queue")) lock (polls) polls.Add(DateTime.UtcNow);
            return base.SendAsync(request, ct);
        }
    }
}
