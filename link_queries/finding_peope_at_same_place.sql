SELECT
    P1."Name" AS Person_A,
    P2."Name" AS Person_B,
    PL."Remarks" AS Place_Type,
    B."Building_Name"
FROM
    "Person-Place" PP1
JOIN
    "Person-Place" PP2 ON PP1."Place_ID" = PP2."Place_ID" AND PP1."Person_ID" < PP2."Person_ID"
JOIN
    "Person" P1 ON PP1."Person_ID" = P1."ID"
JOIN
    "Person" P2 ON PP2."Person_ID" = P2."ID"
JOIN
    "Place" PL ON PP1."Place_ID" = PL."ID"
JOIN
    "Building" B ON PL."Building_ID" = B."ID"
ORDER BY
    B."Building_Name";