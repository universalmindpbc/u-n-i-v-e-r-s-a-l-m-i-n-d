-- Apply after the staging Matrix tables.
CREATE SCHEMA IF NOT EXISTS re_model;
CREATE SCHEMA IF NOT EXISTS re_model_directory;
CREATE TABLE IF NOT EXISTS re_model_directory.profiles(
    id text PRIMARY KEY,
    ordinal integer NOT NULL,
    release text NOT NULL,
    approved jsonb NOT NULL CHECK(jsonb_typeof(approved)='object' AND approved->>'id'=id)
);
CREATE TABLE IF NOT EXISTS re_model.opportunities(
    profile text PRIMARY KEY REFERENCES re_model_directory.profiles(id),
    revision integer NOT NULL CHECK(revision>=0),
    workflow jsonb NOT NULL CHECK(jsonb_typeof(workflow)='object'),
    updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON SCHEMA re_model,re_model_directory FROM PUBLIC;
REVOKE ALL ON re_model.opportunities,re_model_directory.profiles FROM PUBLIC,um_matrix,um_investor,um_grants,um_research_sync;
GRANT USAGE ON SCHEMA re_model,re_model_directory TO rm_matrix;
GRANT SELECT,INSERT ON re_model_directory.profiles TO rm_matrix;
GRANT SELECT,INSERT,UPDATE(workflow,revision,updated_at) ON re_model.opportunities TO rm_matrix;
GRANT UPDATE(approved) ON re_model_directory.profiles TO rm_matrix;
CREATE SCHEMA IF NOT EXISTS research_ingest;
REVOKE ALL ON SCHEMA research_ingest FROM PUBLIC;
CREATE TABLE IF NOT EXISTS research_ingest.checks(day date NOT NULL,provider text NOT NULL CHECK(provider IN ('synapse','desci')),checked_at timestamptz NOT NULL DEFAULT now(),status text NOT NULL CHECK(status IN ('complete','unavailable','partial')),eligible integer NOT NULL DEFAULT 0, PRIMARY KEY(day,provider));
GRANT USAGE ON SCHEMA research_ingest,research_gate TO um_research_sync;
GRANT SELECT,INSERT,UPDATE ON research_ingest.checks TO um_research_sync;
GRANT INSERT(phase,kind,link,revision) ON research_gate.records TO um_research_sync;
GRANT SELECT(day,started_at,checked_at,successful,failed) ON grant_watch.deliveries TO um_matrix;
GRANT USAGE ON SCHEMA research_ingest TO um_matrix;
GRANT SELECT ON research_ingest.checks TO um_matrix;
