from odoo import models, fields, api
from odoo.exceptions import UserError


class SaleOrderLine(models.Model):
    _inherit = "sale.order.line"

    product_personalized_image = fields.Binary(string="Personalized Image")  # Store the customized image

    def _get_sale_order_line_multiline_description_variants(self):
        """
        Return description of custom attributes and no-variant attributes for the sale order line,
        only including those that have actual values.
        """
        self.ensure_one()
        name = ""
        # Custom text attributes — only if custom_value exists
        for pcav in self.product_custom_attribute_value_ids:
            val = pcav.custom_value
            attr_name = pcav.custom_product_template_attribute_value_id.attribute_id.name
            print("\nval>>>>>>>>>>", val)
            print("\nattr_name>>>>>>>>>>", attr_name)
            if val and val.strip():
                line = f"{attr_name}: {val}"
                print(f">>> Adding custom attribute: {line}")
                name += "\n" + line
            else:
                print(f"--- Skipped empty custom attribute: {attr_name}")

        print("\n>>> Final variant description:", name, "\n")
        return name

    def action_preview_image(self):
        self.ensure_one()
        return {
            'type': 'ir.actions.act_window',
            'name': 'Personalized Image Preview',
            'res_model': 'sale.order.line',
            'res_id': self.id,
            'view_mode': 'form',
            'target': 'new',  # Opens in a popup
            'views': [(self.env.ref('website_product_personalisation.sale_order_line_preview_view').id, 'form')],
        }

    def action_download_image(self):
        self.ensure_one()
        if not self.product_personalized_image:
            raise UserError("No image to download.")

        return {
            'type': 'ir.actions.act_url',
            'url': f'/download/image/{self.id}',
            'target': 'self',
        }

