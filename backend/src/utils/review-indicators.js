export const MOODS = [
  "travail",
  "calme",
  "festif",
  "gourmand",
  "sportif",
  "photo",
  "romantique",
  "nature"
];

export const AFFLUENCE_LEVELS = [
  "faible",
  "moderee",
  "elevee"
];

export function calculateReviewIndicators(
  moods = [],
  reviews = []
) {
  const knownMoods = new Set(
    moods.filter((mood) => MOODS.includes(mood))
  );

  const moodReviews = reviews.filter(
    (r) => MOODS.includes(r.moodExperienced)
  );

  // Calcul du score d'ambiance
  const ambianceScore =
    knownMoods.size && moodReviews.length
      ? Math.round(
          100 *
          moodReviews.filter(
            (r) => knownMoods.has(r.moodExperienced)
          ).length /
          moodReviews.length
        )
      : null;

  // Calcul du niveau d'affluence
  const levels = reviews
    .map(
      (r) =>
        AFFLUENCE_LEVELS.indexOf(r.affluenceExperienced) + 1
    )
    .filter((level) => level > 0);

  const affluence = levels.length
    ? AFFLUENCE_LEVELS[
        Math.round(
          levels.reduce((sum, level) => sum + level, 0) /
          levels.length
        ) - 1
      ]
    : "inconnue";

  return { ambianceScore, affluence };
}