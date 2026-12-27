CREATE TABLE claims (
    id            UUID PRIMARY KEY,
    customer_id   VARCHAR(100) NOT NULL,
    customer_tier VARCHAR(20)  NOT NULL,
    text          VARCHAR(4000) NOT NULL,
    metadata_json VARCHAR(4000) NOT NULL,
    status        VARCHAR(20)  NOT NULL,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE claim_classifications (
    id                    UUID PRIMARY KEY,
    claim_id              UUID NOT NULL UNIQUE REFERENCES claims (id),
    module_code           VARCHAR(50),
    claim_type            VARCHAR(30) NOT NULL,
    priority              VARCHAR(2)  NOT NULL,
    justification         VARCHAR(4000) NOT NULL,
    active_incidents_json VARCHAR(8000) NOT NULL,
    suggested_actions_json VARCHAR(16000) NOT NULL,
    created_at            TIMESTAMP WITH TIME ZONE NOT NULL
);
