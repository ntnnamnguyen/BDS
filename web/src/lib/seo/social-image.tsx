import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

export const socialImageAlt =
  "Thế Nam Advisory — Phân tích bất động sản Hà Nội dựa trên dữ liệu";

export const socialImageSize = {
  width: 1200,
  height: 630,
};

export function createSocialImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f4f0e8",
          color: "#171714",
          padding: "72px 80px",
          border: "1px solid #d6c8ae",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 24,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "#8a6a3e",
          }}
        >
          {siteConfig.name}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          <div
            style={{
              display: "flex",
              maxWidth: 940,
              fontSize: 66,
              lineHeight: 1.08,
              fontWeight: 600,
            }}
          >
            Cố vấn đầu tư bất động sản Hà Nội dựa trên dữ liệu
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 25,
              color: "#625e55",
              letterSpacing: "0.04em",
            }}
          >
            Pháp lý · Dòng tiền · Kịch bản rủi ro
          </div>
        </div>
      </div>
    ),
    socialImageSize,
  );
}
