type ActivityState = "completed" | "in-progress";

type ActivityItem = {
  action: string;
  detail: string;
  time: string;
  state: ActivityState;
};

const activityFeed: ActivityItem[] = [
  {
    action: "Trung tâm đã chốt roster ngày 12/12",
    detail: "Phòng Tổ chức",
    time: "05:45",
    state: "completed",
  },
  {
    action: "Ca 1 nhận quân số trên ICS",
    detail: "Đội chỉ huy Quận 1",
    time: "06:10",
    state: "completed",
  },
  {
    action: "Đồng bộ phương tiện với FleetHub",
    detail: "2 xe còn lịch bảo dưỡng",
    time: "07:20",
    state: "in-progress",
  },
  {
    action: "Chờ xác nhận bổ sung lái xe",
    detail: "Phòng Hậu cần",
    time: "07:55",
    state: "in-progress",
  },
];

const activityStateClasses: Record<ActivityState, string> = {
  completed: "border-emerald-200 bg-white text-emerald-700",
  "in-progress": "border-amber-200 bg-amber-50 text-amber-700",
};

export function ActivityTimeline() {
  return (
    <div className="rounded-3xl border bg-white p-6 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-slate-500">
        Activity log
      </p>
      <h3 className="text-xl font-semibold text-slate-900">
        Quy trình sáng nay
      </h3>
      <div className="relative mt-6">
        <span className="absolute left-4 top-2 bottom-2 w-px bg-slate-200" />
        <ul className="space-y-6">
          {activityFeed.map((item, index) => (
            <li key={`${item.time}-${index}`} className="relative pl-12">
              <span
                className={`absolute left-0 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold ${activityStateClasses[item.state]}`}
              >
                {item.time}
              </span>
              <p className="text-sm font-semibold text-slate-900">
                {item.action}
              </p>
              <p className="text-xs uppercase tracking-wide text-slate-400">
                {item.detail}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}


