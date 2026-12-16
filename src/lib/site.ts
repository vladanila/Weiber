export function deployment(basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "") {
  const host = basePath === "/Weiber"
    ? "https://vladanila.github.io"
    : "https://weiber.geetarthasarma1.workers.dev";
  return { basePath, baseUrl: host + basePath };
}
