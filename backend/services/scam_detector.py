class ScamDetector:
    def __init__(self):
        self.suspicious_keywords = [
            "payment", "urgent", "limited offer", "pay now", "wire transfer",
            "bitcoin", "crypto", "investment opportunity", "guaranteed return",
            "act now", "don't miss out", "exclusive deal"
        ]

    def is_suspicious(self, message: str) -> bool:
        message_lower = message.lower()
        return any(keyword in message_lower for keyword in self.suspicious_keywords)

    def get_response(self) -> str:
        return "This request seems suspicious. Please use official communication channels."