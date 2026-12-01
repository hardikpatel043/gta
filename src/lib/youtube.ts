// Links out to YouTube. Videos are never copied; they play from YouTube.

export const watchUrl = (id: string, start?: number) =>
  `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ''}`;

/** YouTube search for walkthroughs of one mission. */
export const missionSearchUrl = (missionName: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`GTA 6 ${missionName} mission walkthrough`)}`;
