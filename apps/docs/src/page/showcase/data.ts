import { airBnbShowcase } from "@/demo/air-bnb/showcase";
import { airbnbPhotoTourShowcase } from "@/demo/airbnb-photo-tour/showcase";
import { bananaMusicShowcase } from "@/demo/banana-music/showcase";
import { cinemaClubShowcase } from "@/demo/cinema-club/showcase";
import { daymarkShowcase } from "@/demo/daymark/showcase";
import { focalShowcase } from "@/demo/focal/showcase";
import { formaShowcase } from "@/demo/forma/showcase";
import { gamjaMarketShowcase } from "@/demo/gamja-market/showcase";
import { googlePhotosShowcase } from "@/demo/google-photos/showcase";
import { honeydropShowcase } from "@/demo/honeydrop/showcase";
import { indexSupplyShowcase } from "@/demo/index-supply/showcase";
import { instagramShowcase } from "@/demo/instagram/showcase";
import { kakaoTalkShowcase } from "@/demo/kakao-talk/showcase";
import { loomShowcase } from "@/demo/loom/showcase";
import { lumaShowcase } from "@/demo/luma/showcase";
import { lumenShowcase } from "@/demo/lumen/showcase";
import { mangoBankShowcase } from "@/demo/mango-bank/showcase";
import { mareShowcase } from "@/demo/mare/showcase";
import { materialMailShowcase } from "@/demo/material-mail/showcase";
import { meridianShowcase } from "@/demo/meridian/showcase";
import { monoShowcase } from "@/demo/mono/showcase";
import { nightshiftShowcase } from "@/demo/nightshift/showcase";
import { noraHaleShowcase } from "@/demo/nora-hale/showcase";
import { orbitShowcase } from "@/demo/orbit/showcase";
import { parcelShowcase, parcelDesktopShowcase } from "@/demo/parcel/showcase";
import { pinterestShowcase } from "@/demo/pinterest/showcase";
import { pleatShowcase } from "@/demo/pleat/showcase";
import { prismShowcase } from "@/demo/prism/showcase";
import { roamShowcase } from "@/demo/roam/showcase";
import { roveShowcase } from "@/demo/rove/showcase";
import { silentRoomShowcase } from "@/demo/silent-room/showcase";
import { tempoShowcase } from "@/demo/tempo/showcase";
import { toneShowcase } from "@/demo/tone/showcase";
import { voyageShowcase } from "@/demo/voyage/showcase";
import { youtubeMobileShowcase } from "@/demo/youtube-mobile/showcase";
import { youtubeMusicWebShowcase } from "@/demo/youtube-music-web/showcase";
import { yuzuClubShowcase } from "@/demo/yuzu-club/showcase";
import type { ShowcaseApp, ShowcaseClip } from "./types";

export type {
  ShowcaseApp,
  ShowcaseClip,
  ShowcasePlatform,
  ShowcaseTourStep,
} from "./types";

/** GitHub tree URL prefix — paths in showcase data are repo-root-relative folders. */
export const GITHUB_BASE = "https://github.com/meursyphus/ssgoi/tree/HEAD";

export function githubUrl(path: string): string {
  return `${GITHUB_BASE}/${path.replace(/^\//, "")}`;
}

export const showcases: ShowcaseApp[] = [
  // Editorial order for the mixed grid. Phones use one column and browser
  // previews two. Keep DOM order aligned with the full-width reading order.
  youtubeMobileShowcase,
  youtubeMusicWebShowcase,
  googlePhotosShowcase,

  orbitShowcase,
  airbnbPhotoTourShowcase,

  prismShowcase,
  airBnbShowcase,
  instagramShowcase,

  kakaoTalkShowcase,
  meridianShowcase,
  pinterestShowcase,

  formaShowcase,
  lumaShowcase,

  materialMailShowcase,
  cinemaClubShowcase,
  tempoShowcase,

  focalShowcase,
  monoShowcase,

  bananaMusicShowcase,
  mareShowcase,
  roveShowcase,

  indexSupplyShowcase,
  nightshiftShowcase,

  loomShowcase,
  gamjaMarketShowcase,
  mangoBankShowcase,

  pleatShowcase,
  toneShowcase,

  daymarkShowcase,
  lumenShowcase,
  voyageShowcase,

  yuzuClubShowcase,
  silentRoomShowcase,

  parcelDesktopShowcase,
  honeydropShowcase,

  parcelShowcase,
  noraHaleShowcase,
  roamShowcase,
];

export function findShowcase(slug: string): ShowcaseApp | undefined {
  return showcases.find((s) => s.slug === slug);
}

/** First showcase + clip demonstrating a given transition, in catalog order. */
export function representativeClip(
  transition: string,
): { showcase: ShowcaseApp; clip: ShowcaseClip } | undefined {
  for (const s of showcases) {
    const clip = s.clips.find((c) => c.transition === transition);
    if (clip) return { showcase: s, clip };
  }
  return undefined;
}
