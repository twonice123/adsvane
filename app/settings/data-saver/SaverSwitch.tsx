"use client";
import { useEffect, useState } from "react";
import { dataSaverOn, setDataSaver } from "@/lib/prefs";
import { Ic, Switch } from "../security/ui";

export default function SaverSwitch() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(dataSaverOn()), []);
  return (
    <div className="sp-sw-row">
      <span className="sp-ic"><Ic n="data" /></span>
      <span className="sp-txt">
        <b>Data saver</b>
        <small>Uses less mobile data. Videos load only while you watch them, and the next videos and pages are not loaded in advance. Videos may take a moment longer to start.</small>
      </span>
      <Switch on={on} label="Data saver" onClick={() => { setDataSaver(!on); setOn(!on); }} />
    </div>
  );
}
