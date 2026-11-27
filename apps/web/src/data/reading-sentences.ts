/* eslint-disable sort-keys */
import type { ReadingSentence } from "@/src/types/reading-sentence";

export const readingSentences = {
  "animals": [
    {
      id: "cat",
      words: ["The", "cat", "says", "meow."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/FED7AA/7C2D12?text=Cat",
    },
    {
      id: "dog",
      words: ["The", "dog", "says", "woof."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/E7E5E4/292524?text=Dog",
    },
    {
      id: "sheep",
      words: ["The", "sheep", "says", "baa."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/F1F5F9/334155?text=Sheep",
    },
    {
      id: "frog",
      words: ["The", "frog", "says", "ribbit."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/BBF7D0/14532D?text=Frog",
    },
    {
      id: "duck",
      words: ["The", "duck", "says", "quack."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/FEF08A/713F12?text=Duck",
    },
  ],
  "activities": [
    {
      id: "brush",
      words: ["I", "brush", "my", "teeth", "every", "day."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/A5F3FC/164E63?text=Brush",
    },
    {
      id: "wash",
      words: ["I", "wash", "my", "hands", "with", "soap."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/BFDBFE/1E3A8A?text=Wash",
    },
    {
      id: "dress",
      words: ["I", "put", "on", "my", "dress."],
      targetWordIndex: 4,
      image: "https://placehold.co/800x600/DDD6FE/4C1D95?text=Dress",
    },
    {
      id: "eat",
      words: ["I", "eat", "my", "breakfast."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/FED7AA/7C2D12?text=Eat",
    },
    {
      id: "play",
      words: ["I", "like", "to", "play", "outside."],
      targetWordIndex: 3,
      image: "https://placehold.co/800x600/FDE68A/78350F?text=Play",
    },
  ],
  "transportations": [
    {
      id: "train",
      words: ["The", "train", "goes", "chugga", "chugga!"],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/BFDBFE/1E3A8A?text=Train",
    },
    {
      id: "car",
      words: ["The", "car", "goes", "vroom", "vroom!"],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/FECACA/7F1D1D?text=Car",
    },
    {
      id: "boat",
      words: ["The", "boat", "sails", "on", "the", "water."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/A5F3FC/164E63?text=Boat",
    },
    {
      id: "airplane",
      words: ["The", "airplane", "flies", "in", "the", "sky."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/E0E7FF/312E81?text=Airplane",
    },
    {
      id: "bus",
      words: ["The", "yellow", "bus", "goes", "beep", "beep!"],
      targetWordIndex: 2,
      image: "https://placehold.co/800x600/FEF08A/713F12?text=Bus",
    },
  ],
  "fruits": [
    {
      id: "banana",
      words: ["I", "eat", "a", "ripe", "banana."],
      targetWordIndex: 4,
      image: "https://placehold.co/800x600/FDE68A/78350F?text=Banana",
    },
    {
      id: "apple",
      words: ["I", "have", "a", "red", "apple."],
      targetWordIndex: 4,
      image: "https://placehold.co/800x600/FCA5A5/7F1D1D?text=Apple",
    },
    {
      id: "pear",
      words: ["A", "pear", "is", "sweet", "and", "juicy."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/BBF7D0/14532D?text=Pear",
    },
    {
      id: "peach",
      words: ["The", "peach", "is", "soft", "and", "pink."],
      targetWordIndex: 1,
      image: "https://placehold.co/800x600/FED7AA/7C2D12?text=Peach",
    },
    {
      id: "mango",
      words: ["Mango", "is", "my", "favorite", "fruit."],
      targetWordIndex: 0,
      image: "https://placehold.co/800x600/FDE68A/78350F?text=Mango",
    },
  ],
} satisfies Record<string, ReadingSentence[]>;
