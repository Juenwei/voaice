/* eslint-disable sort-keys */
import type { FlashcardWord } from "@/src/types/flashcard-word";

// Animals
import catImage from "../assets/flashcards/animals_cat.png";
import dogImage from "../assets/flashcards/animals_dog.png";
import sheepImage from "../assets/flashcards/animals_sheep.png";
import frogImage from "../assets/flashcards/animals_frog.png";
import duckImage from "../assets/flashcards/animals_duck.png";

// Activities
import brushImage from "../assets/flashcards/activities_brush.png";
import washImage from "../assets/flashcards/activities_wash.png";
import dressImage from "../assets/flashcards/activities_dress.png";
import eatImage from "../assets/flashcards/activities_eat.png";
import playImage from "../assets/flashcards/activities_play.png";

// Transportations
import trainImage from "../assets/flashcards/transportations_train.png";
import carImage from "../assets/flashcards/transportations_car.png";
import boatImage from "../assets/flashcards/transportations_boat.png";
import airplaneImage from "../assets/flashcards/transportations_airplane.png";
import busImage from "../assets/flashcards/transportations_bus.png";

// Fruits
import bananaImage from "../assets/flashcards/fruits_banana.png";
import appleImage from "../assets/flashcards/fruits_apple.png";
import pearImage from "../assets/flashcards/fruits_pear.png";
import peachImage from "../assets/flashcards/fruits_peach.png";
import mangoImage from "../assets/flashcards/fruits_mango.png";

export const flashcardWords = {
  animals: [
    {
      id: "cat",
      word: "Cat",
      syllables: ["Cat"],
      phonicsHint: "/k/ sound",
      image: catImage,
    },
    {
      id: "dog",
      word: "Dog",
      syllables: ["Dog"],
      phonicsHint: "/d/ sound",
      image: dogImage,
    },
    {
      id: "sheep",
      word: "Sheep",
      syllables: ["Sheep"],
      phonicsHint: "/sh/ sound",
      image: sheepImage,
    },
    {
      id: "frog",
      word: "Frog",
      syllables: ["Frog"],
      phonicsHint: "/fr/ sound",
      image: frogImage,
    },
    {
      id: "duck",
      word: "Duck",
      syllables: ["Duck"],
      phonicsHint: "/d/ sound",
      image: duckImage,
    },
  ],

  activities: [
    {
      id: "brush",
      word: "Brush",
      syllables: ["Brush"],
      phonicsHint: "/br/ sound",
      image: brushImage,
    },
    {
      id: "wash",
      word: "Wash",
      syllables: ["Wash"],
      phonicsHint: "/w/ sound",
      image: washImage,
    },
    {
      id: "dress",
      word: "Dress",
      syllables: ["Dress"],
      phonicsHint: "/dr/ sound",
      image: dressImage,
    },
    {
      id: "eat",
      word: "Eat",
      syllables: ["Eat"],
      phonicsHint: "/ee/ sound",
      image: eatImage,
    },
    {
      id: "play",
      word: "Play",
      syllables: ["Play"],
      phonicsHint: "/pl/ sound",
      image: playImage,
    },
  ],

  transportations: [
    {
      id: "train",
      word: "Train",
      syllables: ["Train"],
      phonicsHint: "/tr/ sound",
      image: trainImage,
    },
    {
      id: "car",
      word: "Car",
      syllables: ["Car"],
      phonicsHint: "/k/ sound",
      image: carImage,
    },
    {
      id: "boat",
      word: "Boat",
      syllables: ["Boat"],
      phonicsHint: "/b/ sound",
      image: boatImage,
    },
    {
      id: "airplane",
      word: "Airplane",
      syllables: ["Air", "plane"],
      phonicsHint: "/pl/ sound",
      image: airplaneImage,
    },
    {
      id: "bus",
      word: "Bus",
      syllables: ["Bus"],
      phonicsHint: "/b/ sound",
      image: busImage,
    },
  ],

  fruits: [
    {
      id: "banana",
      word: "Banana",
      syllables: ["Ba", "na", "na"],
      phonicsHint: "/b/ sound",
      image: bananaImage,
    },
    {
      id: "apple",
      word: "Apple",
      syllables: ["Ap", "ple"],
      phonicsHint: "/p/ sound",
      image: appleImage,
    },
    {
      id: "pear",
      word: "Pear",
      syllables: ["Pear"],
      phonicsHint: "/p/ sound",
      image: pearImage,
    },
    {
      id: "peach",
      word: "Peach",
      syllables: ["Peach"],
      phonicsHint: "/ch/ sound",
      image: peachImage,
    },
    {
      id: "mango",
      word: "Mango",
      syllables: ["Man", "go"],
      phonicsHint: "/m/ sound",
      image: mangoImage,
    },
  ],
} satisfies Record<string, FlashcardWord[]>;