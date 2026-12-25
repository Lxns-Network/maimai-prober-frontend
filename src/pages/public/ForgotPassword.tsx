import { useState } from "react";
import {
  Title,
  TextInput,
  Text,
  Group,
  Anchor,
  Button,
  LoadingOverlay,
  Center,
  Box,
  Card,
  Container,
} from "@mantine/core";

import { solveCaptcha } from "@/utils/captcha";
import { validateEmail } from "@/utils/validator.ts";
import { Link } from "@/components/Link";
import { useForm } from "@mantine/form";
import { IconArrowLeft, IconMail } from "@tabler/icons-react";
import classes from "../Form.module.css";
import { openRetryModal } from "@/utils/modal.tsx";
import { getQueryErrorMessage } from "@/utils/errors.ts";
import { notifications } from "@mantine/notifications";
import { useForgotPassword } from "@/hooks/mutations/useAuthMutations.ts";

interface FormValues {
  email: string;
}

export default function ForgotPassword() {
  const [visible, setVisible] = useState(false);
  const { mutate: forgotPassword } = useForgotPassword();

  const form = useForm<FormValues>({
    initialValues: {
      email: "",
    },

    validate: {
      email: (value) => validateEmail(value, { allowEmpty: false }),
    },
  });

  const forgotPasswordHandler = async (values: FormValues) => {
    if (visible) return;
    setVisible(true);

    try {
      const captchaToken = await solveCaptcha();

      forgotPassword(
        { values, captchaToken },
        {
          onSuccess: () => {
            notifications.show({
              title: "发送成功",
              message: "请前往你的邮箱查看重置邮件。",
              color: "green",
            });
          },
          onError: (error) => {
            openRetryModal("发送失败", getQueryErrorMessage(error), () =>
              forgotPasswordHandler(values),
            );
          },
          onSettled: () => {
            setVisible(false);
          },
        },
      );
    } catch (error) {
      openRetryModal("发送失败", error instanceof Error ? error.message : String(error), () =>
        forgotPasswordHandler(values),
      );
      setVisible(false);
    }
  };

  return (
    <Container className={classes.root} size={420}>
      <Title order={2} size="h2" fw={900} ta="center">
        重置 maimai DX 查分器密码
      </Title>
      <Text c="dimmed" size="sm" ta="center" mt="sm">
        重置你的 <span className={classes.highlight}>落雪咖啡屋</span> maimai DX 查分器账号密码
      </Text>
      <Card className={classes.card} withBorder shadow="md" p={30} mt={30} radius="md">
        <LoadingOverlay visible={visible} overlayProps={{ radius: "sm", blur: 2 }} zIndex={2} />
        <form onSubmit={form.onSubmit(forgotPasswordHandler)}>
          <TextInput
            name="email"
            label="邮箱"
            variant="filled"
            placeholder="请输入你的邮箱"
            leftSection={<IconMail size={20} stroke={1.5} />}
            {...form.getInputProps("email")}
          />
          <Group justify="space-between" mt="xl">
            <Anchor c="dimmed" size="sm" component={Link} to="/login">
              <Center inline>
                <IconArrowLeft size={18} />
                <Box component="span" ml={5}>
                  返回登录页面
                </Box>
              </Center>
            </Anchor>
            <Button size="sm" type="submit">
              发送重置邮件
            </Button>
          </Group>
        </form>
      </Card>
    </Container>
  );
}
