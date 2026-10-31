export class SyllablesData {
  text: string;
  phoneme: string;

  constructor(text: string, phoneme: string) {
    this.text = text;
    this.phoneme = phoneme;
  }
}

export class GameContent {
  id: number;
  answer: string;
  syllables: SyllablesData[];
  image_link: string;
  video_link?: string;
  max_time_answer: number;

  constructor(
    id: number,
    answer: string,
    syllables: SyllablesData[],
    image_link: string,
    video_link?: string,
    max_time_answer: number = 6.0
  ) {
    this.id = id;
    this.answer = answer;
    this.syllables = syllables;
    this.image_link = image_link;
    this.video_link = video_link;
    this.max_time_answer = max_time_answer;
  }
}

export class MascotData {
  icon_link: string;
  speak_lines: string[];

  constructor(icon_link: string, speak_lines: string[]) {
    this.icon_link = icon_link;
    this.speak_lines = speak_lines;
  }
}

export class CourseData {
  levels: GameContent[];
  current_progress: number;

  constructor(levels: GameContent[], current_progress: number = 0) {
    this.levels = levels;
    this.current_progress = current_progress;
  }

  getCurrentLevel(): GameContent {
    return this.levels[this.current_progress] || this.levels[0];
  }

  isLastLevel(): boolean {
    return this.current_progress >= this.levels.length - 1;
  }

  advance(): boolean {
    if (!this.isLastLevel()) {
      this.current_progress += 1;
      return true;
    }
    return false;
  }

  reset(): void {
    this.current_progress = 0;
  }
}

export class ChildUser {
  id: number;
  name: string;
  age_year: number;
  age_month: number;
  date_enrolled: Date;
  progress_star_count: number;
  icon_link: string;

  constructor(
    id: number,
    name: string,
    age_year: number,
    age_month: number,
    date_enrolled: Date,
    progress_star_count: number,
    icon_link: string
  ) {
    this.id = id;
    this.name = name;
    this.age_year = age_year;
    this.age_month = age_month;
    this.date_enrolled = date_enrolled;
    this.progress_star_count = progress_star_count;
    this.icon_link = icon_link;
  }
}

