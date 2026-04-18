import re
from typing import Dict, Optional

class LeadExtractor:
    def __init__(self):
        self.email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        self.name_pattern = r'\b(?:my name is|I am|this is|hello,?\s*)\s*([A-Za-z\s]+?)(?:\s*(?:from|and|email|purpose|regarding)|\s*$)'

    def extract_lead_info(self, message: str) -> Dict[str, Optional[str]]:
        name = self._extract_name(message)
        email = self._extract_email(message)
        purpose = self._extract_purpose(message)
        return {"name": name, "email": email, "purpose": purpose}

    def _extract_name(self, message: str) -> Optional[str]:
        match = re.search(self.name_pattern, message, re.IGNORECASE)
        if match:
            name = match.group(1).strip()
            # Clean up common prefixes
            name = re.sub(r'^(my name is|i am|this is|hello,?)\s*', '', name, flags=re.IGNORECASE).strip()
            return name if len(name.split()) <= 3 else None  # Avoid long matches
        return None

    def _extract_email(self, message: str) -> Optional[str]:
        match = re.search(self.email_pattern, message)
        return match.group(0) if match else None

    def _extract_purpose(self, message: str) -> Optional[str]:
        # Simple purpose extraction - look for common phrases
        purpose_indicators = [
            "regarding", "about", "for", "concerning", "interested in",
            "want to", "looking for", "need", "inquire about"
        ]
        for indicator in purpose_indicators:
            if indicator in message.lower():
                # Extract text after the indicator
                idx = message.lower().find(indicator)
                purpose = message[idx + len(indicator):].strip()
                # Clean up punctuation and limit length
                purpose = re.sub(r'[^\w\s]', '', purpose).strip()
                return purpose[:100] if purpose else None
        return None