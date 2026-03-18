import type { PropsWithChildren, ReactNode } from "react";

interface PhoneShellProps extends PropsWithChildren {
  overlay?: ReactNode;
}

export const PhoneShell = ({
  children,
  overlay
}: PhoneShellProps) => {
  return (
    <div className="app-stage">
      <aside className="stage-copy">
        <span className="stage-copy__eyebrow">TikFlow</span>
        <h1>竖屏短视频体验，按 TikTok 的交互节奏落地。</h1>
        <p>移动端沉浸式视频流，桌面端用手机框收拢注意力。</p>
      </aside>
      <div className="phone-shell">
        {children}
        {overlay}
      </div>
    </div>
  );
};
