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
import { SignInForm } from "#/features/auth/components/forms/SignInForm";
import { privatePageMetadata } from "#/lib/build-metadata";

export const Route = createFileRoute("/_authLayout/sign-in")({
  head: () => privatePageMetadata({ title: "Sign In" }),
  validateSearch: z.object({
    redirect: z.string().optional(),
    invitationId: z.uuid().optional(),
  }),
  component: SignInPage,
});

function SignInPage() {
  const { redirect, invitationId } = Route.useSearch();

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">Welcome back!</CardTitle>
        <CardDescription>
          Sign in to access your account and continue your journey.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SignInForm
          redirect={redirect ?? DEFAULT_AUTH_PATH}
          invitationId={invitationId}
        />
      </CardContent>
      <CardFooter>
        <div className="w-full text-center text-sm">
          Don&apos;t have an account?{" "}
          <Link to="/sign-up" search={{ invitationId }} className="link">
            Sign up
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}
