"use client";
import { LocationAsk } from "../find/SearchBox";

const reload = () => location.reload();

// Same location ask as Find, so Explore can show posts from shops near you first.
export default function NearAsk() {
  return <LocationAsk onAllowed={reload} />;
}
