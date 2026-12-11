# Database compatibility checks

No migration is required by this project when your existing schema matches the supplied specification. Do not run a schema recreation script. The app expects the five existing tables and `is_creator()` function. If a query fails, compare the real schema with `../SCHEMA_CHECK.sql` and adjust only after confirming the difference.
