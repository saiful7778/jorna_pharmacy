import { createFileRoute, Link } from "@tanstack/react-router";
import z from "zod";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "#/components/ui/card";
import { DEFAULT_AUTH_PATH } from "#/constant";
import { SignUpForm } from "#/features/auth/components/forms/SignUpForm";
import { privatePageMetadata } from "#/lib/build-metadata";

export const Route = createFileRoute("/_authLayout/sign-up")({
  head: () => privatePageMetadata({ title: "Sign Up" }),
  validateSearch: z.object({
    redirect: z.string().optional(),
    invitationId: z.uuid().optional(),
  }),
  component: SignUpPage,
});

function SignUpPage() {
  const { redirect, invitationId } = Route.useSearch();

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">Let&apos;s Get Started!</CardTitle>
        <CardDescription>Sign up to explore amazing features.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SignUpForm
          redirect={redirect ?? DEFAULT_AUTH_PATH}
          invitationId={invitationId}
        />
      </CardContent>
      <CardFooter>
        <div className="w-full text-center text-sm">
          Already have an account?{" "}
          <Link to="/sign-in" search={{ invitationId }} className="link">
            Sign in
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}
