"use client";

import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPinIcon } from "@/components/icons";
import { useLocale, interpolate } from "@/lib/i18n";

export type MapPoint = { lat: number; lng: number };

const DEFAULT_CENTER: MapPoint = { lat: -6.2088, lng: 106.8456 };

const pinIcon = L.divIcon({
  className: "",
  html: `<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#7c4a21;border:2px solid #fff;box-shadow:0 2px 6px rgba(60,30,10,.45)"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 22],
});

function ClickHandler({ onPick }: { onPick: (p: MapPoint) => void }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export function MapPicker({
  point,
  onChange,
}: {
  point: MapPoint | null;
  onChange: (p: MapPoint) => void;
}) {
  const { dict } = useLocale();
  return (
    <div className="overflow-hidden rounded-2xl border border-espresso-200 shadow-[0_1px_2px_rgb(60_30_10/0.04)]">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={13}
        className="h-64 w-full"
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={onChange} />
        {point && <Marker position={[point.lat, point.lng]} icon={pinIcon} />}
      </MapContainer>
      <div className="flex items-center gap-2 bg-cream-50 px-4 py-2.5 text-xs font-medium text-espresso-700">
        <MapPinIcon className="h-4 w-4 shrink-0 text-caramel-600" />
        {point ? (
          <span>
            {interpolate(dict.mapPicker.pointSelected, {
              lat: point.lat.toFixed(5),
              lng: point.lng.toFixed(5),
            })}
          </span>
        ) : (
          <span>{dict.mapPicker.pinPrompt}</span>
        )}
      </div>
    </div>
  );
}
