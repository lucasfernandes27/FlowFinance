import {
  Utensils, Car, Home, Gamepad2, Heart, Receipt, ShoppingBag, MoreHorizontal,
  Plane, Dumbbell, GraduationCap, Gift, Smartphone, Wifi, Zap, Droplet,
  Briefcase, Coffee, Bus, Pizza, ShoppingCart, PiggyBank, CreditCard,
  Wallet, Banknote
} from 'lucide-react';

const iconMap = {
  Utensils, Car, Home, Gamepad2, Heart, Receipt, ShoppingBag, MoreHorizontal,
  Plane, Dumbbell, GraduationCap, Gift, Smartphone, Wifi, Zap, Droplet,
  Briefcase, Coffee, Bus, Pizza, ShoppingCart, PiggyBank, CreditCard,
  Wallet, Banknote
};

export default function CategoryIcon({ name, size = 20, className = '', style = {} }) {
  const Icon = iconMap[name] || MoreHorizontal;
  return <Icon size={size} className={className} style={style} />;
}