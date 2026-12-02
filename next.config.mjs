/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Permite subir hasta 3 soportes de 5 MB al registrar un pago
  experimental: { serverActions: { bodySizeLimit: "16mb" } },
};
export default nextConfig;
