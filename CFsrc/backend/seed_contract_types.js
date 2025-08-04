// Script to seed contract_types collection in MongoDB
// Usage: mongosh < seed_contract_types.js

const contractTypes = [
  "Ambulatory Surgery Center",
  "Ambulatory Surgery Center / Ancillary",
  "Ambulatory Surgery Center / Facility / Professional / Ancillary",
  "Ambulatory Surgery Center / Professional",
  "Ancillary",
  "Ancillary / Professional",
  "Downstream / Ambulatory Surgery Center",
  "Downstream / Ancillary",
  "Downstream / Facility",
  "Downstream / Professional",
  "Facility",
  "Facility / Ambulatory Surgery Center",
  "Facility / Ambulatory Surgery Center / Ancillary",
  "Facility / Ambulatory Surgery Center / Ancillary / Professional",
  "Facility / Ambulatory Surgery Center / Professional",
  "Facility / Ancillary",
  "Facility / Ancillary / Professional",
  "Facility / Professional",
  "Foundation / Facility / Professional",
  "Foundation / Facility / Professional / CAP",
  "Foundation / Professional",
  "Global Risk",
  "Plan to Plan",
  "Professional"
];

function makeCode(name) {
  return name.replace(/\s+/g, '_').replace(/\//g, '_').toUpperCase();
}

const docs = contractTypes.map(function(name, idx) {
  return {
    code: makeCode(name),
    name: name,
    status: "Active",
    sort_order: idx + 1
  };
});

db.contract_types.insertMany(docs);
print('Inserted contract types:', JSON.stringify(docs, null, 2));
