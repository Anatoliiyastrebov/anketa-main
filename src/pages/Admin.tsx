import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  getSubmissions,
  markAsReplied,
  deleteSubmission,
  StoredSubmission,
} from "@/utils/storage";
import { sendReplyToTelegram } from "@/utils/reply";
import { formatMessageForTelegram } from "@/utils/telegram";
import { getQuestionsForUserType } from "@/data/questions";
import {
  MessageCircle,
  Instagram,
  Phone,
  Mail,
  Send,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  Calendar,
  User,
  ArrowLeft,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

const formatUserType = (type: string) => {
  switch (type) {
    case "woman":
      return "👩 Женщина";
    case "man":
      return "👨 Мужчина";
    case "child":
      return "👶 Ребёнок";
    default:
      return type;
  }
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const Admin = () => {
  const [submissions, setSubmissions] = useState<StoredSubmission[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<StoredSubmission | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [submissionToDelete, setSubmissionToDelete] = useState<string | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = () => {
    const data = getSubmissions();
    // Сортируем по дате (новые сначала)
    data.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    setSubmissions(data);
  };

  const handleViewSubmission = (submission: StoredSubmission) => {
    setSelectedSubmission(submission);
    setReplyMessage("");
    setViewDialogOpen(true);
  };

  const handleReply = async () => {
    if (!selectedSubmission || !replyMessage.trim()) {
      toast.error("Введите сообщение для ответа");
      return;
    }

    setIsSending(true);

    // Проверяем, есть ли у пользователя Telegram
    const hasTelegram =
      selectedSubmission.authUser?.platform === "telegram" ||
      selectedSubmission.telegramUser;

    if (hasTelegram) {
      const result = await sendReplyToTelegram(selectedSubmission, replyMessage);
      if (result.success) {
        markAsReplied(selectedSubmission.id, replyMessage);
        toast.success("Ответ успешно отправлен!");
        setReplyMessage("");
        setViewDialogOpen(false);
        setSelectedSubmission(null);
        loadSubmissions();
      } else {
        toast.error(result.error || "Ошибка при отправке ответа");
      }
    } else {
      // Если нет Telegram, просто сохраняем ответ
      markAsReplied(selectedSubmission.id, replyMessage);
      toast.success("Ответ сохранён (у пользователя нет Telegram для отправки)");
      setReplyMessage("");
      setViewDialogOpen(false);
      setSelectedSubmission(null);
      loadSubmissions();
    }

    setIsSending(false);
  };

  const handleDelete = (id: string) => {
    setSubmissionToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (submissionToDelete) {
      deleteSubmission(submissionToDelete);
      toast.success("Анкета удалена");
      loadSubmissions();
      setDeleteDialogOpen(false);
      setSubmissionToDelete(null);
    }
  };

  const getContactInfo = (submission: StoredSubmission) => {
    const contacts: Array<{ type: string; label: string; value: string; icon: React.ReactNode }> = [];

    if (submission.authUser?.platform === "telegram") {
      const user = submission.authUser.user;
      contacts.push({
        type: "telegram",
        label: "Telegram",
        value: user.username ? `@${user.username}` : `ID: ${user.id}`,
        icon: <MessageCircle className="w-4 h-4" />,
      });
    } else if (submission.authUser?.platform === "instagram") {
      const user = submission.authUser.user;
      contacts.push({
        type: "instagram",
        label: "Instagram",
        value: `@${user.username}`,
        icon: <Instagram className="w-4 h-4" />,
      });
    }

    if (submission.contactInfo?.telegram) {
      const isDuplicate = contacts.some(
        (c) => c.type === "telegram" && c.value.includes(submission.contactInfo!.telegram!)
      );
      if (!isDuplicate) {
        contacts.push({
          type: "telegram",
          label: "Telegram (доп.)",
          value: `@${submission.contactInfo.telegram}`,
          icon: <MessageCircle className="w-4 h-4" />,
        });
      }
    }

    if (submission.contactInfo?.instagram) {
      const isDuplicate = contacts.some(
        (c) => c.type === "instagram" && c.value.includes(submission.contactInfo!.instagram!)
      );
      if (!isDuplicate) {
        contacts.push({
          type: "instagram",
          label: "Instagram (доп.)",
          value: `@${submission.contactInfo.instagram}`,
          icon: <Instagram className="w-4 h-4" />,
        });
      }
    }

    if (submission.contactInfo?.phone) {
      contacts.push({
        type: "phone",
        label: "Телефон",
        value: submission.contactInfo.phone,
        icon: <Phone className="w-4 h-4" />,
      });
    }

    if (submission.contactInfo?.email) {
      contacts.push({
        type: "email",
        label: "Email",
        value: submission.contactInfo.email,
        icon: <Mail className="w-4 h-4" />,
      });
    }

    return contacts;
  };

  const canReplyViaTelegram = (submission: StoredSubmission) => {
    return (
      submission.authUser?.platform === "telegram" || !!submission.telegramUser
    );
  };

  const getQuestionText = (submission: StoredSubmission, questionId: string): string => {
    if (!submission.userType) return questionId;
    
    const questions = getQuestionsForUserType(submission.userType);
    for (const group of questions) {
      const question = group.questions.find((q) => q.id === questionId);
      if (question) {
        return question.text;
      }
    }
    return questionId;
  };

  return (
    <>
      <Helmet>
        <title>Админ-панель — Просмотр анкет</title>
      </Helmet>
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Админ-панель</h1>
              <p className="text-muted-foreground mt-1">
                Всего анкет: {submissions.length}
              </p>
            </div>
            <Link to="/">
              <Button variant="outline">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Вернуться к анкете
              </Button>
            </Link>
          </div>

          {submissions.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">Пока нет заполненных анкет</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {submissions.map((submission) => {
                  const contacts = getContactInfo(submission);
                  const canReply = canReplyViaTelegram(submission);

                  return (
                    <motion.div
                      key={submission.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <Card className="h-full flex flex-col">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <CardTitle className="text-lg">
                                {submission.authUser?.platform === "telegram"
                                  ? submission.authUser.user.first_name
                                  : submission.authUser?.platform === "instagram"
                                  ? submission.authUser.user.full_name || submission.authUser.user.username
                                  : "Пользователь"}
                              </CardTitle>
                              <CardDescription className="mt-1">
                                {formatUserType(submission.userType || "")}
                              </CardDescription>
                            </div>
                            <div className="flex gap-2">
                              {submission.replied ? (
                                <Badge variant="default" className="bg-green-500">
                                  <CheckCircle2 className="w-3 h-3 mr-1" />
                                  Отвечено
                                </Badge>
                              ) : (
                                <Badge variant="secondary">
                                  <XCircle className="w-3 h-3 mr-1" />
                                  Не отвечено
                                </Badge>
                              )}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="flex-1 flex flex-col">
                          <div className="space-y-2 mb-4">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="w-4 h-4" />
                              {formatDate(submission.submittedAt)}
                            </div>
                            {contacts.length > 0 && (
                              <div className="space-y-1">
                                {contacts.slice(0, 2).map((contact, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center gap-2 text-sm"
                                  >
                                    {contact.icon}
                                    <span className="text-muted-foreground">
                                      {contact.label}:
                                    </span>
                                    <span className="font-medium">{contact.value}</span>
                                  </div>
                                ))}
                                {contacts.length > 2 && (
                                  <div className="text-xs text-muted-foreground">
                                    +{contacts.length - 2} контактов
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex gap-2 mt-auto">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1"
                              onClick={() => handleViewSubmission(submission)}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Просмотр
                            </Button>

                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDelete(submission.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedSubmission && (
            <>
              <DialogHeader>
                <DialogTitle>Детали анкеты</DialogTitle>
                <DialogDescription>
                  {formatDate(selectedSubmission.submittedAt)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Контактная информация</h3>
                  <div className="space-y-2">
                    {getContactInfo(selectedSubmission).map((contact, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 p-2 bg-muted rounded"
                      >
                        {contact.icon}
                        <span className="font-medium">{contact.label}:</span>
                        <span>{contact.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Ответы на вопросы</h3>
                  <div className="space-y-2">
                    {Object.entries(selectedSubmission.answers).map(([key, value]) => (
                      <div key={key} className="p-3 bg-muted rounded">
                        <div className="font-medium text-sm mb-1">
                          {getQuestionText(selectedSubmission, key)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {Array.isArray(value)
                            ? value.join(", ")
                            : String(value)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedSubmission.replied && (
                  <div>
                    <h3 className="font-semibold mb-2">Ответ</h3>
                    <div className="p-3 bg-green-50 dark:bg-green-950 rounded">
                      <p className="text-sm">{selectedSubmission.replyMessage}</p>
                      {selectedSubmission.repliedAt && (
                        <p className="text-xs text-muted-foreground mt-2">
                          {formatDate(selectedSubmission.repliedAt)}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {!selectedSubmission.replied && canReplyViaTelegram(selectedSubmission) && (
                  <div>
                    <h3 className="font-semibold mb-2">Отправить ответ</h3>
                    <div className="space-y-2">
                      <Label htmlFor="reply-message">Сообщение</Label>
                      <Textarea
                        id="reply-message"
                        value={replyMessage}
                        onChange={(e) => setReplyMessage(e.target.value)}
                        placeholder="Введите сообщение для пользователя..."
                        rows={4}
                      />
                      <Button
                        onClick={handleReply}
                        disabled={!replyMessage.trim() || isSending}
                        className="w-full"
                      >
                        {isSending ? (
                          "Отправка..."
                        ) : (
                          <>
                            <Send className="w-4 h-4 mr-2" />
                            Отправить через Telegram
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {!selectedSubmission.replied && !canReplyViaTelegram(selectedSubmission) && (
                  <div className="p-3 bg-yellow-50 dark:bg-yellow-950 rounded">
                    <p className="text-sm text-muted-foreground">
                      У пользователя нет Telegram для отправки ответа. Используйте
                      другие контакты для связи.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить анкету?</AlertDialogTitle>
            <AlertDialogDescription>
              Это действие нельзя отменить. Анкета будет удалена навсегда.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Удалить</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default Admin;

