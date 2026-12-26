'use client';

import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger
} from '@efolusi/meridian/overlay/DropdownMenu.js';
import '@efolusi/meridian/overlay/DropdownMenu.css';

/* The signed-in account in the header (HeaderAccount): the button in the box of its neighbours, as Meridian's
   account card opens its menu. The icons come drawn from the server (SiteHeader). Arrows, Escape and focus return are the DropdownMenu's. */
export default function AccountMenu({ className, label, name, email, signOutLabel, onSignOut, icons }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className={className} type="button">{icons?.user}{label}{icons?.open}</button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="account-menu">
        <DropdownMenuLabel>{name ? <>{name}<br /></> : null}{email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSignOut}>{icons?.out}{signOutLabel}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
