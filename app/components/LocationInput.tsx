"use client";
import { useState } from "react";
import AddressInput from "./AddressInput";
import type { Place } from "@/app/api/places/route";

// One box for where you are, anywhere in the world: type your full address,
// pick a suggestion (or just keep what you typed), and we place you on the map.
// Sends address, plus city/state/country/lat/lng when a suggestion was picked.
export default function LocationInput({
  id = "loc",
  defaultValue = "",
  start,
  required,
}: {
  id?: string;
  defaultValue?: string;
  start?: { city?: string | null; state?: string | null; country?: string | null; lat?: number | null; lng?: number | null };
  required?: boolean;
}) {
  const [picked, setPicked] = useState({
    city: start?.city || "",
    state: start?.state || "",
    country: start?.country || "",
    lat: start?.lat != null ? String(start.lat) : "",
    lng: start?.lng != null ? String(start.lng) : "",
  });
  return (
    <>
      <AddressInput
        id={id}
        name="address"
        world
        required={required}
        defaultValue={defaultValue}
        placeholder="Type your full address"
        pickText={(p) => p.label}
        onText={() => setPicked({ city: "", state: "", country: "", lat: "", lng: "" })}
        onPick={(p: Place) =>
          setPicked({ city: p.city || "", state: p.state || "", country: p.country || "", lat: p.lat != null ? String(p.lat) : "", lng: p.lng != null ? String(p.lng) : "" })
        }
      />
      <input type="hidden" name="loc_city" value={picked.city} />
      <input type="hidden" name="loc_state" value={picked.state} />
      <input type="hidden" name="loc_country" value={picked.country} />
      <input type="hidden" name="loc_lat" value={picked.lat} />
      <input type="hidden" name="loc_lng" value={picked.lng} />
    </>
  );
}
