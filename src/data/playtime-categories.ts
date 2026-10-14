import type { Category } from "@/src/types/category";
import fruitsImage from "@/src/assets/activity/fruits.png"
import transportationsImage from "@/src/assets/activity/transportations.png"
import animalsImage from "@/src/assets/activity/animals.png"
import activitiesImage from "@/src/assets/activity/activities.png"


export const categories: Category[] = [
  {
    accent: "from-amber-950/80",
    description: "Banana, Apple, Pear, Peach, Mango",
    id: "fruits",
    image: fruitsImage,
    stars: 6,
    title: "fruits",
    totalStars: 12,
  },
  {
    accent: "from-sky-950/80",
    description: "Train, Car, Boat, Airplane, Bus",
    id: "transportations",
    image: transportationsImage,
    stars: 5,
    title: "Transportations",
    totalStars: 12,
  },
  {
    accent: "from-emerald-950/80",
    description: "Cat, Dog, Sheep, Frog, Duck",
    id: "animals",
    image: animalsImage,
    stars: 8,
    title: "Animals",
    totalStars: 12,
  },
  {
    accent: "from-teal-950/80",
    description: "Brush, Wash, Dress, Eat, Play",
    id: "activities",
    image: activitiesImage,
    stars: 3,
    title: "Activities",
    totalStars: 12,
  },
];
