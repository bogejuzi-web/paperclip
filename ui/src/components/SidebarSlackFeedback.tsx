import type { CloudStackPortfolio } from "@/api/cloud";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

const label = "通过 Slack 联系 Paperclip 团队";

export function SidebarSlackFeedback({ feedback, className }: {
  feedback: NonNullable<CloudStackPortfolio["slackFeedback"]>;
  className: string;
}) {
  const triggerClass = cn("group flex size-8 shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", className);
  const logo = <img src="/brands/apps/slack.svg" alt="" className="size-4 grayscale group-hover:grayscale-0 group-focus-visible:grayscale-0" />;
  return (
    <Dialog>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <button type="button" aria-label={label} className={triggerClass}>{logo}</button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent side="top">{label}</TooltipContent>
      </Tooltip>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>你的专属 Slack 频道</DialogTitle>
          <DialogDescription>
            {"message" in feedback ? feedback.message : "打开共享频道，与 Paperclip 团队交流。如果你还未加入，请查看组织所有者的收件箱，获取 Slack 邀请。"}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          {"href" in feedback ? (
            <Button asChild><a href={feedback.href} target="_blank" rel="noreferrer">打开 Slack 频道</a></Button>
          ) : (
            <DialogClose asChild><Button>知道了</Button></DialogClose>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
