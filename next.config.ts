import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    output: "export",
    images: {
        unoptimized: true,
    },
    trailingSlash: true,
    // Let the local preview and a phone on the same network load the server.
    // Next blocks other hosts by default, and the page then never
    // hydrates, so nothing interactive (the theme toggle, say) responds.
    allowedDevOrigins: ["127.0.0.1", "192.168.*.*", "10.*.*.*", "*.local"],
};

export default nextConfig;
