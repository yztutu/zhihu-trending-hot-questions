export type Item = {
  card_id?: string;
  target: {
    title: string;
    id: number;
  };
};

export type Question = {
  title: string;
  url: string;
};

export type HotList = {
  data: Item[];
};
