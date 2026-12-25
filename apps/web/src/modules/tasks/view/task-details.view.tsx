import { reatomComponent } from "@reatom/react";
import { BellRing, CalendarX, Lock, Pencil, Plus, Repeat, Trash2 } from "lucide-react";

import { Button, CheckButton, CheckIcon, Section, SectionItem } from "@/modules/ui";

import type { SubtaskRow, TaskDetails as Details } from "../task-details.lib.ts";
import type { TasksScreenModel } from "../vm/tasks.vm.ts";
import { TaskAlbum } from "./task-album.view.tsx";

type DetailsProps = { task: Details; model: TasksScreenModel };

const TaskHeader = reatomComponent(
  ({ task, model }: DetailsProps) => (
    <Section>
      <SectionItem
        icon={task.isPrivate ? Lock : undefined}
        title={task.when ?? "Без срока"}
        subtitle={task.facts}
        after={
          <Button size="icon" variant="ghost" aria-label="Изменить" onClick={model.edit}>
            <Pencil />
          </Button>
        }
      />
      {task.repeats !== undefined && <SectionItem icon={Repeat} title={task.repeats} />}
      {task.reminders !== undefined && <SectionItem icon={BellRing} title={task.reminders} />}
      {task.note !== undefined && <SectionItem title={task.note} />}
      <SectionItem
        leading={<CheckIcon isTicked={task.completed !== undefined} />}
        title={task.completed === undefined ? "Отметить выполненным" : "Вернуть в работу"}
        subtitle={task.completed}
        onClick={model.toggleOpened}
      />
      {task.isRecurring && (
        <SectionItem icon={CalendarX} title="Пропустить этот раз" onClick={model.skipOccurrence} />
      )}
    </Section>
  ),
  "TaskHeader",
);

type SubtaskProps = { subtask: SubtaskRow; model: TasksScreenModel };

const SubtaskItem = reatomComponent(({ subtask, model }: SubtaskProps) => {
  const buttons = [
    { label: "Изменить шаг", icon: <Pencil />, onClick: model.editSubtask },
    { label: "Удалить шаг", icon: <Trash2 />, onClick: model.removeSubtask },
  ];

  return (
    <SectionItem
      control={
        <CheckButton
          label={`${subtask.status === "completed" ? "Вернуть в работу" : "Отметить выполненным"}: ${subtask.title}`}
          isChecked={subtask.status === "completed"}
          isAlert={subtask.status === "overdue"}
          onClick={() => {
            model.toggleSubtask(subtask.id);
          }}
        />
      }
      title={subtask.title}
      isDone={subtask.status === "completed"}
      subtitle={subtask.subtitle}
      after={
        <span className="flex shrink-0 gap-(--row-actions-gap)">
          {buttons.map(({ label, icon, onClick }) => (
            <Button
              key={label}
              size="icon"
              variant="ghost"
              aria-label={`${label}: ${subtask.title}`}
              onClick={() => {
                onClick(subtask.id);
              }}
            >
              {icon}
            </Button>
          ))}
        </span>
      }
    />
  );
}, "SubtaskItem");

export function TaskDetails({ task, model }: DetailsProps) {
  return (
    <>
      <TaskHeader task={task} model={model} />
      {task.canAddSubtask && (
        <Section title={task.stepsTitle}>
          {task.subtasks.map((subtask) => (
            <SubtaskItem key={subtask.id} subtask={subtask} model={model} />
          ))}
          <SectionItem icon={Plus} title="Добавить шаг" onClick={model.addSubtask} />
        </Section>
      )}
      {task.album !== null && <TaskAlbum album={task.album} onOpen={model.openAlbum} />}
      {task.canDelete && (
        <Section>
          <SectionItem
            icon={Trash2}
            isDestructive
            title="Удалить дело"
            onClick={model.removeTask}
          />
        </Section>
      )}
    </>
  );
}
