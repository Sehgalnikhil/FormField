from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class QuestionItem(BaseModel):
    id: str
    type: Literal[
        "short_text",
        "long_text",
        "multiple_choice",
        "email",
        "number",
        "rating",
        "yes_no",
        "date",
    ]
    title: str
    description: str = ""
    required: bool = True
    options: List[str] = Field(default_factory=list)
    columns: List[str] = Field(default_factory=list)
    multipleSelection: bool = False
    randomize: bool = False
    otherOption: bool = False
    noneOption: bool = False
    verticalAlignment: bool = True
    mediaUrl: str = ""
    variant: str = ""
    placeholder: str = ""
    customPlaceholder: bool = False
    maxLengthEnabled: bool = False
    maxLength: Optional[int] = None
    contactProperty: str = ""
    countryCode: str = "+1"
    autofill: bool = False
    scaleMin: Optional[int] = None
    scaleMax: Optional[int] = None
    leftLabel: str = ""
    rightLabel: str = ""
    groupId: str = ""
    groupTitle: str = ""
    children: List["QuestionItem"] = Field(default_factory=list)
    logicRules: List[Dict[str, str]] = Field(default_factory=list)
    alwaysGoTo: str = ""
    hideRules: List[Dict[str, str]] = Field(default_factory=list)
    calculations: List[Dict[str, str]] = Field(default_factory=list)


QuestionItem.model_rebuild()


class WelcomeScreen(BaseModel):
    enabled: bool = False
    title: str = "Welcome to our form"
    description: str = "Takes about 1 minute to complete."
    buttonText: str = "Start"
    imageUrl: str = ""
    showTimeToComplete: bool = True
    showSubmissions: bool = False


class EndingScreen(BaseModel):
    enabled: bool = True
    title: str = "Thanks for completing this form!"
    description: str = "Your response has been saved."
    buttonText: str = "Submit another"
    buttonUrl: str = ""


class FormTheme(BaseModel):
    background: str = "#1F1A24"
    textColor: str = "#FAF9FB"
    accentColor: str = "#FFFFFF"
    buttonTextColor: str = "#191919"
    fontFamily: str = "Inter"
    backgroundImage: str = ""
    welcomeScreen: Optional[WelcomeScreen] = None
    endingScreen: Optional[EndingScreen] = None
    multipleEndings: List[EndingScreen] = Field(default_factory=list)
    maxResponses: Optional[int] = None
    closeDate: str = ""
    closedMessage: str = ""
    bgOverlay: str = "none"
    webhookUrl: str = ""
    layoutMode: Literal["universal", "classic", "card"] = "universal"
    syncToContacts: bool = True
    showBranding: bool = True
    showNavigationArrows: bool = True
    showProgressBar: bool = True
    formMode: Literal["universal", "lead_qualification", "knowledge_quiz", "match_quiz"] = "universal"
    language: str = "English"


class FormCreate(BaseModel):
    title: str = "Untitled form"
    description: str = ""
    slug: Optional[str] = None
    theme: Optional[FormTheme] = None
    questions: Optional[List[QuestionItem]] = None


class FormUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    slug: Optional[str] = None
    theme: Optional[FormTheme] = None
    status: Optional[Literal["draft", "published"]] = None
    questions: Optional[List[QuestionItem]] = None


class PromptGenerateRequest(BaseModel):
    prompt: str


class ResponseSubmit(BaseModel):
    answers: Dict[str, Any]
    sessionId: str = ""


class ContactCreate(BaseModel):
    name: str = "Demo Contact"
    email: str
    source: Literal["manual", "imported", "form", "mcp"] = "manual"
    listName: str = "All contacts"


class ContactUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    listName: Optional[str] = None


class AutomationCreate(BaseModel):
    name: str = ""
    triggerType: Literal["form_submission", "contact_created", "scheduled"] = "form_submission"
    formId: str = ""
    actionType: Literal["send_email", "send_sms", "add_contact", "webhook"] = "send_email"
    config: Dict[str, Any] = Field(default_factory=dict)
    active: bool = True


class AutomationUpdate(BaseModel):
    name: Optional[str] = None
    triggerType: Optional[Literal["form_submission", "contact_created", "scheduled"]] = None
    formId: Optional[str] = None
    actionType: Optional[Literal["send_email", "send_sms", "add_contact", "webhook"] ] = None
    config: Optional[Dict[str, Any]] = None
    active: Optional[bool] = None


class AIChatRequest(BaseModel):
    message: str


class AICopilotRequest(BaseModel):
    command: str
    questions: List[Dict[str, Any]] = Field(default_factory=list)
    theme: Dict[str, Any] = Field(default_factory=dict)


class FormEventRequest(BaseModel):
    sessionId: str
    eventType: Literal["view", "step", "partial", "complete"]
    questionId: str = ""
    durationMs: int = 0


class McpRpcRequest(BaseModel):
    jsonrpc: str = "2.0"
    id: Any = None
    method: str
    params: Optional[Dict[str, Any]] = None


class PageCreate(BaseModel):
    title: str
    slug: Optional[str] = None
    headline: str = ""
    subheadline: str = ""
    ctaLabel: str = "Get started"
    embeddedFormId: str = ""
    themePreset: Literal["plum", "midnight", "olive", "minimal"] = "plum"
    heroLayout: Literal["split", "centered"] = "split"
    accentColor: str = ""
    bgColor: str = ""
    highlights: List[str] = Field(default_factory=list)
    status: Literal["draft", "published"] = "draft"


class PageUpdate(BaseModel):
    title: Optional[str] = None
    slug: Optional[str] = None
    headline: Optional[str] = None
    subheadline: Optional[str] = None
    ctaLabel: Optional[str] = None
    embeddedFormId: Optional[str] = None
    themePreset: Optional[Literal["plum", "midnight", "olive", "minimal"]] = None
    heroLayout: Optional[Literal["split", "centered"]] = None
    accentColor: Optional[str] = None
    bgColor: Optional[str] = None
    highlights: Optional[List[str]] = None
    status: Optional[Literal["draft", "published"]] = None


class WorkspaceInviteCreate(BaseModel):
    email: str
    role: Literal["admin", "editor", "viewer"] = "editor"
    workspaceName: str = "My workspace"
