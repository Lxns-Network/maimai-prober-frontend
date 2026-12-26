import { useEffect, useState } from "react";
import {
  Title,
  PasswordInput,
  TextInput,
  Text,
  Group,
  Anchor,
  Button,
  LoadingOverlay,
  Alert,
  useComputedColorScheme,
  Card,
  SegmentedControl,
  Container,
} from "@mantine/core";

import { solveCaptcha } from "@/utils/captcha";
import { useForm } from "@mantine/form";
import { validateEmail, validateExistingPassword, validateUserName } from "@/utils/validator.ts";
import { IconAlertCircle, IconLock, IconMail, IconUser } from "@tabler/icons-react";
import classes from "../Form.module.css";
import {
  consumeSessionExpired,
  getSentryUser,
  isTokenExpired,
  isTokenUndefined,
  resolvePostLoginTarget,
} from "@/utils/session.ts";
import * as Sentry from "@sentry/react";
import { openAlertModal, openRetryModal } from "@/utils/modal.tsx";
import { getQueryErrorMessage } from "@/utils/errors.ts";
import { PasskeyLogin } from "@/components/Settings/PasskeyLogin.tsx";
import { useQueryState } from "nuqs";
import { usePageContext } from "vike-react/usePageContext";
import { navigate } from "vike/client/router";
import { useLogin } from "@/hooks/mutations/useAuthMutations.ts";

interface FormValues {
  name?: string;
  email?: string;
  password: string;
}

export default function Login() {
  const [method, setMethod] = useState<"name" | "email">("name");
  const [visible, setVisible] = useState(false);
  const computedColorScheme = useComputedColorScheme("light");
  const pageContext = usePageContext();
  const [urlRedirect] = useQueryState("redirect");
  const { mutate: login } = useLogin();

  useEffect(() => {
    const sessionExpired = consumeSessionExpired() || pageContext.loginState?.expired;

    if (sessionExpired) {
      openAlertModal("你已登出", "登录会话已过期，请重新登录。");
    } else if (pageContext.loginState?.reset) {
      openAlertModal("重置成功", "请使用新密码登录。");
    }
  }, [pageContext.loginState]);

  const form = useForm<FormValues>({
    initialValues: {
      name: "",
      email: "",
      password: "",
    },

    validate: (values) => {
      const errors: Record<string, string | null> = {};

      if (!values.name && !values.email) {
        errors.name = "用户名不能为空";
        errors.email = "邮箱不能为空";
      } else {
        if (values.name && validateUserName(values.name, { allowEmpty: false })) {
          errors.name = validateUserName(values.name, { allowEmpty: false });
        }
        if (values.email && validateEmail(values.email, { allowEmpty: false })) {
          errors.email = validateEmail(values.email, { allowEmpty: false });
        }
      }

      const passwordError = validateExistingPassword(values.password);
      if (passwordError) {
        errors.password = passwordError;
      }

      return errors;
    },

    transformValues: (values) => {
      if (method === "name") {
        return {
          name: values.name,
          password: values.password,
        };
      } else {
        return {
          email: values.email,
          password: values.password,
        };
      }
    },
  });

  const loginHandler = async (values: FormValues) => {
    if (visible) return;
    setVisible(true);

    try {
      const captchaToken = await solveCaptcha();

      login(
        { values, captchaToken },
        {
          onSuccess: async (data) => {
            localStorage.setItem("token", data.token);
            Sentry.setUser(getSentryUser());

            const redirect = urlRedirect || pageContext.redirect;
            const target = await resolvePostLoginTarget(redirect);
            window.location.href = target;
          },
          onError: (error) => {
            openRetryModal("登录失败", getQueryErrorMessage(error), () => loginHandler(values));
            setVisible(false);
          },
        },
      );
    } catch (error) {
      openRetryModal("登录失败", error instanceof Error ? error.message : String(error), () =>
        loginHandler(values),
      );
      setVisible(false);
    }
  };

  return (
    <Container className={classes.root} size={420}>
      <Title order={2} size="h2" fw={900} ta="center">
        登录到 maimai DX 查分器
      </Title>
      <Text c="dimmed" size="sm" ta="center" mt="sm">
        请使用 <span className={classes.highlight}>落雪咖啡屋</span> maimai DX 查分器账号登录
      </Text>
      {!isTokenUndefined() && !isTokenExpired() && (
        <Alert variant="light" icon={<IconAlertCircle />} mt="xl" radius="md">
          你已登录，如果想要切换账号，请先登出。
        </Alert>
      )}
      <SegmentedControl
        fullWidth
        mt={30}
        radius="md"
        data={[
          {
            label: (
              <Group gap={10} justify="center" wrap="nowrap">
                <IconUser size={16} />
                <span>用户名登录</span>
              </Group>
            ),
            value: "name",
          },
          {
            label: (
              <Group gap={10} justify="center" wrap="nowrap">
                <IconMail size={16} />
                <span>邮箱登录</span>
              </Group>
            ),
            value: "email",
          },
        ]}
        value={method}
        onChange={(value) => {
          setMethod(value as "name" | "email");
          form.setFieldValue("name", "");
          form.setFieldValue("email", "");
        }}
      />
      <Card className={classes.card} withBorder shadow="md" p={30} mt="md">
        <LoadingOverlay visible={visible} overlayProps={{ radius: "sm", blur: 2 }} zIndex={2} />
        <form onSubmit={form.onSubmit(loginHandler)}>
          {method === "name" && (
            <TextInput
              name="name"
              autoComplete="username webauthn"
              label="用户名"
              variant="filled"
              placeholder="请输入你的用户名"
              leftSection={<IconUser size={20} stroke={1.5} />}
              {...form.getInputProps("name")}
            />
          )}
          {method === "email" && (
            <TextInput
              name="email"
              autoComplete="username webauthn"
              label="邮箱"
              variant="filled"
              placeholder="请输入你的邮箱"
              leftSection={<IconMail size={20} stroke={1.5} />}
              {...form.getInputProps("email")}
            />
          )}
          <Group justify="space-between" mt="md">
            <Text component="label" htmlFor="password" size="sm">
              密码
            </Text>
            <Anchor
              onClick={() => navigate("/forgot-password")}
              style={(theme) => ({
                paddingTop: 2,
                color: theme.colors[theme.primaryColor][computedColorScheme === "dark" ? 4 : 6],
                fontWeight: 500,
                fontSize: theme.fontSizes.xs,
              })}
            >
              忘记密码？
            </Anchor>
          </Group>
          <PasswordInput
            id="password"
            name="password"
            variant="filled"
            placeholder="请输入你的密码"
            leftSection={<IconLock size={20} stroke={1.5} />}
            {...form.getInputProps("password")}
          />
          <Group justify="flex-end" mt="xl">
            <Button size="sm" variant="default" color="gray" onClick={() => navigate("/register")}>
              注册
            </Button>
            <Button size="sm" type="submit">
              登录
            </Button>
          </Group>
        </form>
        <PasskeyLogin />
      </Card>
    </Container>
  );
}
