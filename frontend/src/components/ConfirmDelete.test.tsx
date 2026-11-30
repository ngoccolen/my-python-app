import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ConfirmDelete from "./ConfirmDelete";

describe("ConfirmDelete", () => {
  it("「削除する」で確認が出て、「はい」で消す", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <ConfirmDelete message="この項目を削除します。よろしいですか。" onConfirm={onConfirm} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "削除する" }));
    expect(screen.getByText("この項目を削除します。よろしいですか。")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "はい" }));

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("「いいえ」なら消さずに、確認を閉じる", () => {
    const onConfirm = vi.fn();
    render(<ConfirmDelete message="消しますか" onConfirm={onConfirm} />);

    fireEvent.click(screen.getByRole("button", { name: "削除する" }));
    fireEvent.click(screen.getByRole("button", { name: "いいえ" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.queryByText("消しますか")).not.toBeInTheDocument();
  });

  it("「いいえ」を最初に選んでおく", () => {
    render(<ConfirmDelete message="消しますか" onConfirm={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "削除する" }));

    expect(screen.getByRole("button", { name: "いいえ" })).toHaveFocus();
  });

  it("消せなかったら、理由を出して、もう一度押せる", async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error("500"));
    render(<ConfirmDelete message="消しますか" onConfirm={onConfirm} />);

    fireEvent.click(screen.getByRole("button", { name: "削除する" }));
    fireEvent.click(screen.getByRole("button", { name: "はい" }));

    expect(
      await screen.findByText("削除できませんでした。もう一度お試しください。"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "はい" })).toBeEnabled();
  });
});
