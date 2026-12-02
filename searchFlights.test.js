const test = require("node:test");
const assert = require("node:assert/strict");
const { searchFlights } = require("./searchFlights");

test("find the outbound flight", () => {
    const result = searchFlights(
        "St. Petersburg",
        "Rockford",
        "2022-03-16"
    );
    assert.equal(result.length, 1);
    assert.equal(result[0].flightNumber, "F3573659");
});

test("excludes flights above the max price", () => {
    const results = searchFlights(
        "St. Petersburg",
        "Rockford",
        "2022-03-16",
        400
    );
    assert.deepEqual(results, []);
});

test("rejects an impossiable calander date", () => {
    assert.throws(
        () => searchFlights(
            "St. Petersburg", 
            "Rockford", 
            "2022-02-30"),
        /Date must be a real calendar date/
    );
});