# CA certificate for the database connection (public, not a secret)

Put Supabase's CA certificate here as `supabase-ca.crt` (PEM). Download it yourself from the Supabase dashboard (project Connect or Database settings, SSL configuration) and read that page.
The Docker image copies this folder to `/app/certs/`, and the connection string then says:

    SSL Mode=VerifyFull;Root Certificate=/app/certs/supabase-ca.crt

so the API checks that the server certificate chains to this CA and matches the host name. Do not commit private keys here; only the public CA certificate belongs in this folder.
If verification cannot be made to work with the pooler host, `docs/deploy-demo.md` explains the weaker fallback.
