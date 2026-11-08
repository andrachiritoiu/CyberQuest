import { Camera, CircleHelp, Cpu, House, Laptop, Monitor, Printer, Router, Server, Smartphone, Tv } from 'lucide-react';
import type { DeviceType } from '../types';
export const icons = { router:Router, laptop:Laptop, desktop:Monitor, camera:Camera, tv:Tv, printer:Printer, iot:Cpu, hub:House, server:Server, phone:Smartphone, unknown:CircleHelp };
export function DeviceIcon({type,size=24}:{type:DeviceType;size?:number}) { const Icon=icons[type]; return <Icon size={size} strokeWidth={1.5} aria-hidden="true" />; }
