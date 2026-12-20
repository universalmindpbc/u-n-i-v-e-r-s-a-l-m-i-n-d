-- Matrix staging. No change to the investor projection or funding decisions.
CREATE TABLE IF NOT EXISTS universal_mind.grant_opportunities (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 details jsonb NOT NULL CHECK (jsonb_typeof(details)='object' AND char_length(trim(details->>'title'))>0
   AND details->>'url' LIKE 'https://%' AND octet_length(details::text)<16000),
 revision integer NOT NULL DEFAULT 1 CHECK (revision>0),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_grant_per_round ON universal_mind.grant_opportunities
  (lower(trim(details->>'title')), lower(trim(details->>'funder')), coalesce(details->>'deadline',''));
REVOKE ALL ON universal_mind.grant_opportunities FROM PUBLIC,um_investor,um_grants,um_research_sync;
GRANT SELECT,INSERT(details),UPDATE(details,revision,updated_at) ON universal_mind.grant_opportunities TO um_matrix;

-- Staff can propose an interpretation. Research administration reviews the evidence and interpretation independently.
CREATE TABLE IF NOT EXISTS research_gate.assessments (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 phase smallint NOT NULL CHECK(phase BETWEEN 0 AND 4),
 kind text NOT NULL CHECK(kind IN ('publication','synapse')),
 link text NOT NULL, revision text NOT NULL,
 metric text NOT NULL CHECK(
   (phase=0 AND metric='prototype') OR (phase=4 AND metric='vision') OR
   (phase=1 AND metric='validation') OR (phase=3 AND metric='repeatability') OR
   (phase BETWEEN 1 AND 3 AND metric IN ('stress','connection'))),
 outcome text NOT NULL CHECK(outcome IN ('success','mixed','failure')),
 target text NOT NULL CHECK(length(trim(target)) BETWEEN 1 AND 240),
 observed text NOT NULL CHECK(length(trim(observed)) BETWEEN 1 AND 240),
 reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 300),
 proposed_at timestamptz NOT NULL DEFAULT now(),
 reviewed_at timestamptz, reviewer text, retired_at timestamptz,
 CHECK (reviewed_at IS NULL OR (reviewed_at>=proposed_at AND length(trim(coalesce(reviewer,'')))>0)),
 FOREIGN KEY(phase,kind,link,revision) REFERENCES research_gate.records(phase,kind,link,revision),
 UNIQUE(phase,kind,link,revision,metric)
);
CREATE OR REPLACE VIEW research_gate.staff_assessments WITH (security_barrier=true) AS
 SELECT a.phase,a.kind,a.link,a.revision,a.metric,a.outcome,a.target,a.observed,a.reason,
        CASE WHEN r.review='verified' AND a.reviewed_at IS NOT NULL THEN a.reviewed_at END AS assessed,
        a.proposed_at,a.id
 FROM research_gate.assessments a JOIN research_gate.records r USING(phase,kind,link,revision)
 WHERE r.review<>'retired' AND a.retired_at IS NULL;
REVOKE ALL ON research_gate.assessments,research_gate.staff_assessments FROM PUBLIC,um_investor,um_grants,um_research_sync,um_matrix;
GRANT SELECT ON research_gate.staff_assessments TO um_matrix;
GRANT INSERT(phase,kind,link,revision,metric,outcome,target,observed,reason) ON research_gate.assessments TO um_matrix;
