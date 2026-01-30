SELECT
    P."Name",
    M."MSISDN" AS subscriber_number,
    CC."Date of Call",
    CC."Ans Time",
    CC."Duration of Call",
    CC."Destination No.",
    CC."Call Direction"
FROM
    "Person" P
JOIN
    "Person-MSISDN" PM ON P."ID" = PM."Person_ID"
JOIN
    "MSISDN" M ON PM."MSISDN_ID" = M."ID"
JOIN
    "Calling-Called" CC ON M."MSISDN"::VARCHAR = CC."Sub No"::VARCHAR
WHERE
    P."Name" = 'Lim Wei Sheng'  -- Replace with the person you are interested in
ORDER BY
    CC."Date of Call", CC."Ans Time";