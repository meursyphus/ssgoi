import Image from "next/image";
import { preload } from "react-dom";

export function Daylight() {
  // Have the other exposure ready before the first wipe.
  preload("/demo/luma/night.jpg", { as: "image" });
  return (
    <Image
      unoptimized
      priority
      width={1024}
      height={1024}
      className="size-full object-cover"
      src="/demo/luma/day.jpg"
      alt="Opal glass and bronze table lamp on a wooden console in daylight"
    />
  );
}

export function AfterDark() {
  preload("/demo/luma/day.jpg", { as: "image" });
  return (
    <Image
      unoptimized
      priority
      width={1024}
      height={1024}
      className="size-full object-cover"
      src="/demo/luma/night.jpg"
      alt="The same table lamp casting a warm pool of light after dark"
    />
  );
}
