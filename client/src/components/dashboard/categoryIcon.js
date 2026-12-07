import {
  BookIcon,
  LaptopIcon,
  ShoppingBagIcon,
  LayersIcon,
  HandshakeIcon,
  SwapIcon,
} from '../icons';

const KEYWORD_ICONS = [
  [/book|academic|stationery/i, BookIcon],
  [/laptop|mobile|electronic|calculator/i, LaptopIcon],
  [/furniture|hostel/i, LayersIcon],
  [/bicycle|sport/i, SwapIcon],
  [/lab|drafter/i, HandshakeIcon],
];

export default function categoryIcon(name) {
  const match = KEYWORD_ICONS.find(([pattern]) => pattern.test(name || ''));
  return match ? match[1] : ShoppingBagIcon;
}
