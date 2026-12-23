export type SocialPlatform = "facebook" | "tiktok" | "instagram" | "youtube";

export interface SocialLink {
  platform: SocialPlatform;
  label: string;
  url: string | null;
}

export const socialLinks: SocialLink[] = [
  { platform: "facebook", label: "Facebook", url: null },
  { platform: "tiktok", label: "TikTok", url: null },
  { platform: "instagram", label: "Instagram", url: null },
  { platform: "youtube", label: "YouTube", url: null },
];
