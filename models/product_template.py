from odoo import models, fields, api

class ProductTemplate(models.Model):
    _inherit = "product.template"

    is_custom = fields.Boolean(string="Customised Product")

    def _get_combination_info(self, combination=None, **kwargs):
        """ Override Odoo's base `_get_combination_info` method to add custom attributes dynamically. """
        result = super()._get_combination_info(combination, **kwargs)

        # Get the product variant based on the combination
        if combination:
            variant = self._get_variant_for_combination(combination)
        else:
            variant = self.env['product.product'].search([('product_tmpl_id', '=', self.id)], limit=1)

        if variant:
            custom_attributes = {}
            for attr in variant.custom_attributes:

                custom_attributes[attr.attr_id.name] = {
                    "attr_id": attr.attr_id.id,
                    "name": attr.name,
                    "top": attr.top,
                    "left": attr.left,
                    "font_color": attr.font_color,
                    "font_size": attr.font_size,
                    "max_char": attr.max_char,
                }

            result.update({"custom_input_style": custom_attributes})
            print("\nResult -------", result, "\n")

        result.update({"is_customised": self.is_custom})
        print("\nFinal_Result -------", result, "\n")

        return result
    