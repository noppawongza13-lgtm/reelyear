import { ImageResponse } from "next/og";

export const alt = "ReelYear — Your Year in Film";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const sprockets = Array.from({ length: 14 });
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0E0F12",
          color: "#F2ECE1",
          padding: "42px 58px",
          fontFamily: "Georgia, serif",
          position: "relative",
        }}
      >
        {/* Top 35mm sprocket rail */}
        <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
          {sprockets.map((_, idx) => (
            <div
              key={`top-${idx}`}
              style={{
                width: 44,
                height: 14,
                borderRadius: 3,
                backgroundColor: "rgba(242,236,225,0.16)",
              }}
            />
          ))}
        </div>

        {/* Center Vintage Screening Card */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 44,
            margin: "24px 0",
          }}
        >
          {/* Left editorial headline */}
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 18,
                fontFamily: "monospace",
                letterSpacing: "0.24em",
                color: "#FF8000",
                fontWeight: 700,
              }}
            >
              <span>●</span>
              <span>35MM EDITION · ANNUAL SCREENING</span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                marginTop: 18,
                fontSize: 82,
                lineHeight: 0.98,
                letterSpacing: "-0.02em",
              }}
            >
              <span>Your 2026,</span>
              <span style={{ color: "#FF8000", fontStyle: "italic" }}>
                on one reel.
              </span>
            </div>

            <div
              style={{
                marginTop: 22,
                fontSize: 22,
                fontFamily: "sans-serif",
                color: "rgba(242,236,225,0.68)",
                lineHeight: 1.45,
                maxWidth: 620,
              }}
            >
              Turn your Letterboxd diary into a 35mm cinema recap — ratings,
              genres, cinema passport, directors & shareable ticket stubs.
            </div>
          </div>

          {/* Right vintage ticket stub preview */}
          <div
            style={{
              width: 340,
              backgroundColor: "#F2ECE1",
              color: "#141414",
              borderRadius: 20,
              padding: "26px 28px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxShadow: "0 24px 70px rgba(0,0,0,0.65)",
              border: "2px solid rgba(242,236,225,0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px dashed rgba(20,20,20,0.25)",
                paddingBottom: 14,
              }}
            >
              <span
                style={{
                  fontSize: 13,
                  fontFamily: "monospace",
                  fontWeight: 700,
                  letterSpacing: "0.18em",
                  color: "#57524A",
                }}
              >
                ADMIT ONE
              </span>
              <span
                style={{
                  fontSize: 12,
                  fontFamily: "monospace",
                  fontWeight: 800,
                  letterSpacing: "0.16em",
                  color: "#D93829",
                  border: "2px solid #D93829",
                  borderRadius: 4,
                  padding: "3px 8px",
                }}
              >
                REEL YEAR · 2026
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", margin: "24px 0" }}>
              <span
                style={{
                  fontSize: 13,
                  fontFamily: "monospace",
                  letterSpacing: "0.18em",
                  color: "#57524A",
                }}
              >
                OFFICIAL PROGRAM
              </span>
              <span style={{ fontSize: 54, lineHeight: 1.05, marginTop: 6 }}>
                15 Frames
              </span>
              <span
                style={{
                  fontSize: 16,
                  fontFamily: "sans-serif",
                  color: "#57524A",
                  marginTop: 8,
                }}
              >
                100% private · local in browser
              </span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderTop: "1px dashed rgba(20,20,20,0.25)",
                paddingTop: 14,
                fontSize: 12,
                fontFamily: "monospace",
                fontWeight: 700,
                letterSpacing: "0.16em",
                color: "#141414",
              }}
            >
              <span>9 LANGUAGES</span>
              <span style={{ color: "#008C34" }}>● 35MM</span>
            </div>
          </div>
        </div>

        {/* Bottom 35mm sprocket rail */}
        <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
          {sprockets.map((_, idx) => (
            <div
              key={`bot-${idx}`}
              style={{
                width: 44,
                height: 14,
                borderRadius: 3,
                backgroundColor: "rgba(242,236,225,0.16)",
              }}
            />
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
