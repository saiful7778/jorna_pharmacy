declare module 'virtual:metadata' {
  type Img = { url: string; type?: string; width?: number; height?: number }
  export const icons: Array<Record<string, string>>
  export const manifest: string | null
  export const openGraphImage: Img | null
  export const twitterImage: Img | null
}