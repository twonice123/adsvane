// Type the address by hand, box by box (street, apartment, city, state, ZIP, country), for places the suggestions don't know.
// When any of these is filled in, it is saved instead of the search box above.
const FIELDS = [
  { key: "m_street", label: "Street address", ph: "Street address", ac: "address-line1", max: 120 },
  { key: "m_unit", label: "Apartment, suite or unit (optional)", ph: "Apartment, suite or unit", ac: "address-line2", max: 80 },
  { key: "m_city", label: "City", ph: "City", ac: "address-level2", max: 80 },
  { key: "m_state", label: "State, province or region", ph: "State, province or region", ac: "address-level1", max: 60 },
  { key: "m_zip", label: "ZIP or postal code (optional)", ph: "ZIP or postal code", ac: "postal-code", max: 20 },
  { key: "m_country", label: "Country", ph: "Country", ac: "country-name", max: 60 },
];

export default function ManualAddress({ idPrefix, kind = "fld" }: { idPrefix: string; kind?: "fld" | "ff" }) {
  return (
    <div className="man-addr">
      <p className="man-h">Or enter your address manually</p>
      {FIELDS.map((f) =>
        kind === "ff" ? (
          <label key={f.key} className="ff">
            <span>{f.label}</span>
            <input name={f.key} type="text" maxLength={f.max} autoComplete={f.ac} placeholder={f.ph} />
          </label>
        ) : (
          <div key={f.key} className="fld">
            <label htmlFor={`${idPrefix}-${f.key}`}>{f.label}</label>
            <input id={`${idPrefix}-${f.key}`} name={f.key} type="text" maxLength={f.max} autoComplete={f.ac} placeholder={f.ph} />
          </div>
        ),
      )}
    </div>
  );
}
