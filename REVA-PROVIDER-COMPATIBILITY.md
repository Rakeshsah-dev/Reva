# Reva 5.8.3 provider compatibility candidate
Base: Reva 5.8.2 (f4e8116e971a6dc28b08b7ec745653f17db6fff1).
Compared upstream Vega v6.0.1 (26eb44fddb55f985c8c29264f13bc7f9d4e32bee)
and main (41e0f6e0f97b3c64fe554ad5fb348d9e26de84bf) on 2026-12-28.
Independent adaptation of the provider contract: array and object manifests,
source metadata records, explicit module capabilities, catalogue-hosted post/search
handlers, optional catalogue filter arguments, provider detail fields, and
sandbox export discovery. Existing module version checks, safe paths, local
bundle validation, and sandbox permissions remain in place. The streaming
Home does not activate non-streaming providers; their entries remain in the
provider manager. The upstream Feed UI, tracking accounts, forced app updates,
and experimental Flicks are not included. The new catalogue filter UI and
catalogue-only Feed are not included. A provider that explicitly requires a
different application or access permission is not impersonated.
