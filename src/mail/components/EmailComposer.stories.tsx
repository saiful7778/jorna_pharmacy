/** @jsxRuntime automatic */
import { useState } from "react";

import type { Meta, StoryObj } from "@storybook/tanstack-react";

import { EmailComposer } from "./EmailComposer";

const meta = {
  title: "Mail/EmailComposer",
  component: EmailComposer,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="mx-auto w-full max-w-2xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof EmailComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

const SAMPLE_CONTENT = `<p>Hi there,</p><p>Here's the updated design. Let me know what you think.</p><ul><li>First item</li><li>Second item</li></ul><blockquote>Thanks!</blockquote>`;

export const Default: Story = {};

export const WithContent: Story = {
  args: {
    content: SAMPLE_CONTENT,
  },
};

export const ReadOnly: Story = {
  args: {
    content: SAMPLE_CONTENT,
    editable: false,
  },
};

export const CustomPlaceholder: Story = {
  args: {
    placeholder: "Reply to the customer…",
  },
};

export const LongBody: Story = {
  args: {
    content: Array.from(
      { length: 12 },
      (_, i) => `<p>Paragraph ${i + 1}</p>`
    ).join(""),
  },
};

/**
 * `onEmptyChange` is what a form uses to validate the body without reading the
 * document on every keystroke. Delete everything to watch it flip back to
 * "empty".
 */
export const EmptyStateTracking: Story = {
  render: (args) => {
    function EmptyStateTrackingExample() {
      const [isEmpty, setIsEmpty] = useState(true);

      return (
        <div className="space-y-2">
          <EmailComposer {...args} onEmptyChange={setIsEmpty} />
          <p className="text-sm text-muted-foreground">
            Empty: {String(isEmpty)}
          </p>
        </div>
      );
    }

    return <EmptyStateTrackingExample />;
  },
  args: {
    content: SAMPLE_CONTENT,
  },
};
