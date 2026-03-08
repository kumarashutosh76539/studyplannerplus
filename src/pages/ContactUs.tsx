import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Mail, MessageSquare, Phone, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";

const ContactUs = () => {
  const navigate = useNavigate();

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      <div className="flex items-center gap-2 mb-2">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
      </div>

      <h1 className="text-2xl font-display font-black gradient-text">Contact Us</h1>
      <p className="text-sm text-muted-foreground">We'd love to hear from you! Reach out with any questions, feedback, or suggestions.</p>

      <div className="grid gap-3">
        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold">Email</p>
              <a href="mailto:support@studyplannerplus.com" className="text-xs text-primary hover:underline">
                support@studyplannerplus.com
              </a>
              <p className="text-[10px] text-muted-foreground mt-0.5">We typically reply within 24 hours</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <MessageSquare className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold">Feedback & Suggestions</p>
              <p className="text-xs text-muted-foreground">Have an idea to improve StudyPlanner+? We're always looking for ways to make your study experience better.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Phone className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold">Support Hours</p>
              <p className="text-xs text-muted-foreground">Monday - Saturday: 9:00 AM - 6:00 PM IST</p>
              <p className="text-xs text-muted-foreground">Sunday: Closed</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold">Location</p>
              <p className="text-xs text-muted-foreground">India</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ContactUs;
