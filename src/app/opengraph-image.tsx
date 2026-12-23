import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "CDR Connect: plataforma nacional de Castillo del Rey Honduras";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const screenshot = await readFile(
  join(process.cwd(), "public/cdr-connect-social-preview.png"),
  "base64",
);
const screenshotSrc = `data:image/png;base64,${screenshot}`;

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "36px 24px",
          background: "#10243a",
        }}
      >
        {/* The Open Graph renderer requires a native image element. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={screenshotSrc}
          alt={alt}
          width={1152}
          height={535}
          style={{ objectFit: "contain", borderRadius: 14 }}
        />
      </div>
    ),
    size,
  );
}
