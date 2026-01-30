function parseCoord(value) {
  if (typeof value === "number") return value;

  if (typeof value === "string") {
    const parsed = Number(
      value
        .replace(/\./g, "") // hapus pemisah ribuan
        .replace(",", "."), // jaga-jaga desimal koma
    );

    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function normalizeCoordinates(coords) {
  if (!coords) return null;

  const lat = parseCoord(coords.lat);
  const lng = parseCoord(coords.lng);

  if (
    lat === null ||
    lng === null ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new Error("Invalid coordinates format");
  }

  return { lat, lng };
}

export { parseCoord, normalizeCoordinates };
