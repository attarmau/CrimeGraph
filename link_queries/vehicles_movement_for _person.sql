SELECT
    P."Name",
    V."Registration_Number",
    C."Name" AS Carpark_Name,
    CV."Entry_DateTime",
    CV."Exit_DateTime"
FROM
    "Person" P
JOIN
    "Person-Vehicle" PV ON P."ID" = PV."Person ID"
JOIN
    "Vehicle" V ON PV."Vehicle ID" = V."ID"
JOIN
    "Carpark-Vehicle" CV ON V."ID" = CV."Vehicle_ID"
JOIN
    "Carpark" C ON CV."Carpark_ID" = C."ID"
WHERE
    P."Name" = 'Lim Wei Sheng'  -- Replace with the person you are interested in
ORDER BY
    CV."Entry_DateTime";