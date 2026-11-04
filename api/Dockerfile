# API image for the free-tier demo (Vercel container on Vercel Functions, or Render as the fallback). Build context is this folder (api/).
#   docker build -t dbp-api -f api/Dockerfile api
# Vercel: set the project Root Directory to `api` so this is the root Dockerfile (a file named Dockerfile.vercel is the other name the Container preset looks for).
# No secrets here: connection string, Auth__Key and Auth__CodePepper are environment variables set on the host. No seed runs in this image.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Api/Api.csproj Api/
COPY Data/Data.csproj Data/
RUN dotnet restore Api/Api.csproj
COPY Api/ Api/
COPY Data/ Data/
RUN dotnet publish Api/Api.csproj -c Release -o /app --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app .
# Public CA certificate for verify-full database connections (see certs/README.md). Not a secret.
COPY certs/ ./certs/
# Kestrel binds to the PORT environment variable when it is set (the app reads it; Vercel routes to PORT, default 80), otherwise to ASPNETCORE_HTTP_PORTS.
# 8080 keeps the process unprivileged (the image runs as the non-root user below, which cannot bind port 80).
# Hosting__TrustForwardedHeaders is deliberately NOT set here: trusting X-Forwarded-For is a deployment choice (an env var set on the host).
ENV PORT=8080 \
    ASPNETCORE_HTTP_PORTS=8080 \
    ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
# The base image ships a non-root user named "app".
USER app
ENTRYPOINT ["dotnet", "Api.dll"]
