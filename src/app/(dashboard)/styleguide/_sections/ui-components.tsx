"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircle, Check, Zap } from "lucide-react";
import { useState } from "react";

export function UIComponentsSection() {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="space-y-12">
      {/* Buttons */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Buttons</h3>
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-medium text-[var(--muted-foreground)] mb-3">Variants</h4>
            <div className="flex flex-wrap gap-2">
              <Button>Default</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="link">Link</Button>
            </div>
          </div>
          <div>
            <h4 className="text-sm font-medium text-[var(--muted-foreground)] mb-3">Sizes</h4>
            <div className="flex flex-wrap gap-2 items-center">
              <Button size="xs">XS</Button>
              <Button size="sm">SM</Button>
              <Button size="default">Default</Button>
              <Button size="lg">LG</Button>
              <Button size="icon" className="h-6 w-6"><Zap className="h-3 w-3" /></Button>
              <Button size="icon-sm" className="h-7 w-7"><Zap className="h-3 w-3" /></Button>
              <Button size="icon" className="h-8 w-8"><Zap className="h-4 w-4" /></Button>
              <Button size="icon-lg" className="h-9 w-9"><Zap className="h-4 w-4" /></Button>
            </div>
          </div>
        </div>
      </div>

      {/* Badges */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Badges</h3>
        <div className="flex flex-wrap gap-2">
          <Badge>Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="destructive">Destructive</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="warning">Warning</Badge>
        </div>
      </div>

      {/* Cards */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Cards</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Default Card</CardTitle>
              <CardDescription>This is a standard card with full width</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">Card content goes here with padding and background.</p>
            </CardContent>
          </Card>
          <Card size="sm">
            <CardHeader>
              <CardTitle>Small Card</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">Compact card variant</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Form Elements */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Form Elements</h3>
        <div className="space-y-4 max-w-sm">
          <div>
            <Label htmlFor="input-demo">Text Input</Label>
            <Input id="input-demo" placeholder="Enter text..." />
          </div>
          <div>
            <Label htmlFor="textarea-demo">Textarea</Label>
            <Textarea id="textarea-demo" placeholder="Enter multi-line text..." rows={3} />
          </div>
          <div>
            <Label htmlFor="select-demo">Select</Label>
            <Select>
              <SelectTrigger id="select-demo">
                <SelectValue placeholder="Choose an option" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="opt1">Option 1</SelectItem>
                <SelectItem value="opt2">Option 2</SelectItem>
                <SelectItem value="opt3">Option 3</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-3">
            <Label htmlFor="switch-demo">Toggle</Label>
            <Switch id="switch-demo" />
          </div>
          <div className="flex items-center gap-3">
            <Checkbox id="check-demo" />
            <Label htmlFor="check-demo">Checkbox option</Label>
          </div>
        </div>
      </div>

      {/* Avatar */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Avatars</h3>
        <div className="flex gap-4 items-center">
          <Avatar>
            <AvatarImage src="https://github.com/shadcn.png" />
            <AvatarFallback>CN</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>JD</AvatarFallback>
          </Avatar>
        </div>
      </div>

      {/* Tooltips */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Tooltips</h3>
        <div className="flex gap-4">
          <Tooltip>
            <TooltipTrigger>
              <Button variant="outline" size="icon">
                <Zap className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Activate power mode</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Dialog */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Dialogs</h3>
        <Button onClick={() => setDialogOpen(true)}>Open Dialog</Button>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Dialog Title</DialogTitle>
              <DialogDescription>This is a dialog component example</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm">Dialog content can contain any elements.</p>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Separator */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Separator</h3>
        <p className="text-sm text-[var(--muted-foreground)] mb-3">Horizontal divider:</p>
        <Separator className="my-2" />
        <p className="text-sm text-[var(--muted-foreground)]">Content after separator</p>
      </div>

      {/* Table */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Tables</h3>
        <div className="overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Component</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Button</TableCell>
                <TableCell>Primitive</TableCell>
                <TableCell><Badge>Ready</Badge></TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Card</TableCell>
                <TableCell>Composite</TableCell>
                <TableCell><Badge>Ready</Badge></TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Dialog</TableCell>
                <TableCell>Composite</TableCell>
                <TableCell><Badge>Ready</Badge></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Skeleton */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Skeleton Loaders</h3>
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
        </div>
      </div>
    </div>
  );
}
